import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { WorkspaceService } from "../workspace/workspace.service";

@Controller("tools")
@UseGuards(AuthGuard)
export class DirectoryController {
  constructor(
    private readonly toolsService: ToolsService,
    private readonly workspaceService: WorkspaceService,
  ) {}

  @Post("list-directory")
  async listDirectory(
    @Body() body: { workspaceId: string; path?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.workspaceService.assertOwned(body.workspaceId, user.id);
    return this.toolsService.listDirectory(body.workspaceId, {
      path: body.path ?? "",
    });
  }
}
