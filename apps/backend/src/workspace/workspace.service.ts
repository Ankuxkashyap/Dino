import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { existsSync, statSync } from "fs";
import { resolve, win32, posix, sep, relative } from "path";
import { v4 as uuid } from "uuid";
import type { WorkspaceConfig } from "@ai-agent/shared-types";

@Injectable()
export class WorkspaceService {
  private workspaces = new Map<string, WorkspaceConfig>();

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

  register(rootPath: string, name: string): WorkspaceConfig {
    console.log("RAW rootPath received:", JSON.stringify(rootPath));

    const absolutePath = this.resolveCrossPlatform(rootPath);
    console.log(`Registering workspace at: ${absolutePath} with name: ${name}`);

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
    this.workspaces.set(workspace.id, workspace);
    console.log(`Workspace registered: ${workspace.id}`);
    return workspace;
  }

  get(id: string): WorkspaceConfig {
    const workspace = this.workspaces.get(id);
    if (!workspace) {
      throw new NotFoundException(`Workspace not found: ${id}`);
    }
    return workspace;
  }

  list(): WorkspaceConfig[] {
    return Array.from(this.workspaces.values());
  }

  resolveSafePath(workspaceId: string, relativePath: string): string {
    const workspace = this.get(workspaceId);
    const target = resolve(workspace.rootPath, relativePath);

    const rel = relative(workspace.rootPath, target);
    const escapesRoot =
      rel === ".." || rel.startsWith(`..${sep}`) || resolve(rel) === rel;

    if (escapesRoot) {
      throw new BadRequestException(
        `Path escapes workspace boundary: ${relativePath}`,
      );
    }
    return target;
  }
}
