import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash } from "crypto";
import { promises as fs } from "fs";
import { dirname, join } from "path";
import { v4 as uuid } from "uuid";
import type {
  ProposedEdit,
  ReadFileArgs,
  ListDirectoryArgs,
  ProposeEditArgs,
} from "@ai-agent/shared-types";
import { WorkspaceService } from "../workspace/workspace.service";
import { PrismaService } from "../prisma/prisma.service";

const IGNORED_DIRS = new Set(["node_modules", ".git", ".next", ".turbo", "dist", "build"]);

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const errCode = (err: unknown) => (err as NodeJS.ErrnoException)?.code;

@Injectable()
export class ToolsService {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly prisma: PrismaService,
  ) {}

  async readFile(workspaceId: string, args: ReadFileArgs): Promise<string> {
    const absolutePath = await this.workspaceService.resolveSafePath(workspaceId, args.path);
    try {
      return await fs.readFile(absolutePath, "utf-8");
    } catch (err) {
      if (errCode(err) === "ENOENT") {
        throw new NotFoundException(`File not found: ${args.path}`);
      }
      throw err;
    }
  }

  async listDirectory(workspaceId: string, args: ListDirectoryArgs): Promise<string[]> {
    const absolutePath = await this.workspaceService.resolveSafePath(workspaceId, args.path || "");
    let entries;
    try {
      entries = await fs.readdir(absolutePath, { withFileTypes: true });
    } catch (err) {
      if (errCode(err) === "ENOENT") {
        throw new NotFoundException(`Directory not found: ${args.path || "."}`);
      }
      throw err;
    }
    return entries
      .filter((e) => !(e.isDirectory() && IGNORED_DIRS.has(e.name)))
      .map((e) => (e.isDirectory() ? `${e.name}/` : e.name))
      .sort();
  }

  async proposeEdit(
    workspaceId: string,
    sessionId: string,
    args: ProposeEditArgs,
  ): Promise<ProposedEdit> {
    await this.workspaceService.resolveSafePath(workspaceId, args.path);

    let originalContent = "";
    let baseHash: string | null = null;
    try {
      originalContent = await this.readFile(workspaceId, { path: args.path });
      baseHash = sha(originalContent);
    } catch (err) {
      if (!(err instanceof NotFoundException)) throw err;
    }

    const edit = await this.prisma.proposedEdit.create({
      data: {
        workspaceId,
        sessionId,
        path: args.path,
        originalContent,
        baseHash,
        newContent: args.newContent,
        reason: args.reason,
        status: "pending",
      },
    });
    return {
      id: edit.id,
      path: edit.path,
      originalContent: edit.originalContent,
      newContent: edit.newContent,
      reason: edit.reason,
      status: "pending",
    };
  }

  async applyEdit(workspaceId: string, editId: string): Promise<ProposedEdit> {
    const record = await this.prisma.proposedEdit.findFirst({ where: { id: editId, workspaceId } });
    if (!record) throw new NotFoundException(`No edit ${editId} in this workspace`);
    if (record.status !== "pending")
      throw new BadRequestException(`Edit was already ${record.status}.`);

    const absolutePath = await this.workspaceService.resolveSafePath(workspaceId, record.path);

    let currentHash: string | null = null;
    try {
      currentHash = sha(await fs.readFile(absolutePath, "utf-8"));
    } catch (err) {
      if (errCode(err) !== "ENOENT") throw err;
    }
    const originalHash = record.baseHash;
    if (currentHash !== originalHash) {
      throw new ConflictException(
        "The file changed on disk after this edit was proposed. " +
          "Ask the assistant to propose it again.",
      );
    }

    await fs.mkdir(dirname(absolutePath), { recursive: true });

    const tmpPath = join(dirname(absolutePath), `.${uuid()}.tmp`);
    await fs.writeFile(tmpPath, record.newContent, "utf-8");
    try {
      await fs.rename(tmpPath, absolutePath);
    } catch (err) {
      await fs.rm(tmpPath, { force: true });
      throw err;
    }

    const updated = await this.prisma.proposedEdit.updateMany({
      where: { id: editId, workspaceId, status: "pending" },
      data: { status: "accepted" },
    });
    if (!updated.count) throw new ConflictException("Edit status changed while applying it.");
    return {
      id: record.id,
      path: record.path,
      originalContent: record.originalContent,
      newContent: record.newContent,
      reason: record.reason,
      status: "accepted",
    };
  }

  async rejectEdit(workspaceId: string, editId: string): Promise<void> {
    const updated = await this.prisma.proposedEdit.updateMany({
      where: { id: editId, workspaceId, status: "pending" },
      data: { status: "rejected" },
    });
    if (!updated.count) throw new NotFoundException(`No pending edit ${editId} in this workspace`);
  }
}
