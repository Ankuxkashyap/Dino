import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import type { ApplyEditRequest, RejectEditRequest } from "@ai-agent/shared-types";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { WorkspaceService } from "../workspace/workspace.service";

@Controller("edits")
@UseGuards(AuthGuard)
export class ToolsController {
  constructor(
    private readonly toolsService: ToolsService,
    private readonly workspaceService: WorkspaceService,
  ) {}

  @Post("apply")
  async apply(@Body() body: ApplyEditRequest, @CurrentUser() user: AuthenticatedUser) {
    await this.workspaceService.assertOwned(body.workspaceId, user.id);
    const edit = await this.toolsService.applyEdit(body.workspaceId, body.editId);
    return { success: true, path: edit.path };
  }

  @Post("reject")
  async reject(@Body() body: RejectEditRequest, @CurrentUser() user: AuthenticatedUser) {
    await this.workspaceService.assertOwned(body.workspaceId, user.id);
    await this.toolsService.rejectEdit(body.workspaceId, body.editId);
    return { success: true };
  }
}
