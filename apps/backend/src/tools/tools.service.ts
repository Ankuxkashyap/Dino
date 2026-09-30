import { Injectable } from "@nestjs/common";
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { v4 as uuid } from "uuid";
import type {
  ProposedEdit,
  ReadFileArgs,
  ListDirectoryArgs,
  ProposeEditArgs,
} from "@ai-agent/shared-types";
import { WorkspaceService } from "../workspace/workspace.service";

@Injectable()
export class ToolsService {
  // Pending edits keyed by edit id. Nothing here has touched disk yet.
  private pendingEdits = new Map<string, ProposedEdit>();

  constructor(private readonly workspaceService: WorkspaceService) {}

  readFile(workspaceId: string, args: ReadFileArgs): string {
    const absolutePath = this.workspaceService.resolveSafePath(
      workspaceId,
      args.path,
    );
    return readFileSync(absolutePath, "utf-8");
  }

  listDirectory(workspaceId: string, args: ListDirectoryArgs): string[] {
    const absolutePath = this.workspaceService.resolveSafePath(
      workspaceId,
      args.path || "",
    );
    return readdirSync(absolutePath).map((entry) => {
      const isDir = statSync(`${absolutePath}/${entry}`).isDirectory();
      return isDir ? `${entry}/` : entry;
    });
  }

  // Does NOT write to disk. Stages the change so the frontend can show
  // a diff and the user can accept/reject before anything is mutated.
  proposeEdit(workspaceId: string, args: ProposeEditArgs): ProposedEdit {
    let originalContent = "";
    try {
      originalContent = this.readFile(workspaceId, { path: args.path });
    } catch {
      originalContent = ""; // file doesn't exist yet, treat as a new file
    }

    const edit: ProposedEdit = {
      id: uuid(),
      path: args.path,
      originalContent,
      newContent: args.newContent,
      reason: args.reason,
      status: "pending",
    };
    this.pendingEdits.set(edit.id, edit);
    return edit;
  }

  getPendingEdit(editId: string): ProposedEdit | undefined {
    return this.pendingEdits.get(editId);
  }

  applyEdit(workspaceId: string, editId: string): ProposedEdit {
    const edit = this.pendingEdits.get(editId);
    if (!edit) {
      throw new Error(`No pending edit with id ${editId}`);
    }

    const absolutePath = this.workspaceService.resolveSafePath(
      workspaceId,
      edit.path,
    );
    writeFileSync(absolutePath, edit.newContent, "utf-8");

    edit.status = "accepted";
    this.pendingEdits.set(editId, edit);
    return edit;
  }

  rejectEdit(editId: string): ProposedEdit {
    const edit = this.pendingEdits.get(editId);
    if (!edit) {
      throw new Error(`No pending edit with id ${editId}`);
    }
    edit.status = "rejected";
    this.pendingEdits.set(editId, edit);
    return edit;
  }
}
