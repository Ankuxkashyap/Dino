import { Body, Controller, Post } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import type { ApplyEditRequest, RejectEditRequest } from "@ai-agent/shared-types";

@Controller("edits")
export class ToolsController {
  constructor(private readonly toolsService: ToolsService) {}

  @Post("apply")
  async apply(@Body() body: ApplyEditRequest) {
    const edit = await this.toolsService.applyEdit(body.workspaceId, body.editId);
    return { success: true, path: edit.path };
  }

  @Post("reject")
  async reject(@Body() body: RejectEditRequest) {
    await this.toolsService.rejectEdit(body.workspaceId, body.editId);
    return { success: true };
  }
}
