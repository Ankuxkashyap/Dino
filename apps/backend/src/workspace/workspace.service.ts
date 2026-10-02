import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
  ConflictException,
} from "@nestjs/common";
import { existsSync, realpathSync, statSync } from "fs";
import { resolve, win32, posix, sep, relative } from "path";
import { v4 as uuid } from "uuid";
import type { WorkspaceConfig } from "@ai-agent/shared-types";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class WorkspaceService {
  private readonly logger = new Logger(WorkspaceService.name);
  constructor(private readonly prisma: PrismaService) {}

  private resolveCrossPlatform(rawPath: string): string {
    const trimmed = rawPath.trim();
    const isWindowsStylePath = /^[a-zA-Z]:[\\/]/.test(trimmed);
    const isPosixAbsolutePath = trimmed.startsWith("/");

    if (isWindowsStylePath) return win32.resolve(trimmed);
    if (isPosixAbsolutePath) return posix.resolve(trimmed);
    throw new BadRequestException(
      `"${rawPath}" does not look like a valid absolute path ` +
        `(Windows: "D:\\..." or POSIX: "/..."). Got (trimmed): "${trimmed}"`,
    );
  }

  async register(ownerId: string, rootPath: string, name: string): Promise<WorkspaceConfig> {
    const absolutePath = this.resolveCrossPlatform(rootPath);
    this.logger.log(`Registering workspace: ${name} (${absolutePath})`);

    if (!existsSync(absolutePath)) {
      throw new BadRequestException(`Path does not exist: ${absolutePath}`);
    }
    if (!statSync(absolutePath).isDirectory()) {
      throw new BadRequestException(`Path is not a directory: ${absolutePath}`);
    }

    const workspace: WorkspaceConfig = {
      id: uuid(),
      rootPath: absolutePath,
      name,
    };
    const existing = await this.prisma.workspace.findUnique({ where: { rootPath: absolutePath } });
    if (existing) {
      if (existing.ownerId !== ownerId)
        throw new ConflictException("This project folder is already connected to another account.");
      return existing;
    }
    try {
      await this.prisma.workspace.create({ data: { ...workspace, ownerId } });
    } catch {
      // A concurrent registration of the same path can win after the lookup.
      const raced = await this.prisma.workspace.findUnique({ where: { rootPath: absolutePath } });
      if (raced?.ownerId === ownerId) return raced;
      if (raced)
        throw new ConflictException("This project folder is already connected to another account.");
      throw new ConflictException("Could not register this workspace.");
    }
    this.logger.log(`Workspace registered: ${workspace.id}`);
    return workspace;
  }

  async get(id: string, ownerId: string): Promise<WorkspaceConfig> {
    const workspace = await this.prisma.workspace.findFirst({ where: { id, ownerId } });
    if (!workspace) {
      throw new NotFoundException(`Workspace not found: ${id}`);
    }
    return workspace;
  }

  async list(ownerId: string): Promise<WorkspaceConfig[]> {
    const workspaces = await this.prisma.workspace.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
    });
    return workspaces;
  }

  async assertOwned(id: string, ownerId: string): Promise<void> {
    const count = await this.prisma.workspace.count({ where: { id, ownerId } });
    if (!count) throw new NotFoundException(`Workspace not found: ${id}`);
  }

  async resolveSafePath(workspaceId: string, relativePath: string): Promise<string> {
    const workspace = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) {
      throw new NotFoundException(`Workspace not found: ${workspaceId}`);
    }
    const target = resolve(workspace.rootPath, relativePath);

    const rel = relative(workspace.rootPath, target);
    const escapesRoot = rel === ".." || rel.startsWith(`..${sep}`) || resolve(rel) === rel;

    if (escapesRoot) {
      throw new BadRequestException(`Path escapes workspace boundary: ${relativePath}`);
    }
    const rootReal = realpathSync(workspace.rootPath);
    let targetReal: string;
    try {
      targetReal = realpathSync(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      // New files may have missing parent directories; find the nearest existing ancestor.
      let ancestor = resolve(target, "..");
      while (!existsSync(ancestor) && ancestor !== rootReal) ancestor = resolve(ancestor, "..");
      const ancestorReal = realpathSync(ancestor);
      targetReal = resolve(ancestorReal, relative(ancestor, target));
    }
    const realRelative = relative(rootReal, targetReal);
    if (
      realRelative === ".." ||
      realRelative.startsWith(`..${sep}`) ||
      resolve(realRelative) === realRelative
    ) {
      throw new BadRequestException(`Path escapes workspace boundary: ${relativePath}`);
    }
    return target;
  }
}
