import { Body, Controller, Post } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import type { ApplyEditRequest } from "@ai-agent/shared-types";

@Controller("edits")
export class ToolsController {
  constructor(private readonly toolsService: ToolsService) {}

  @Post("apply")
  apply(@Body() body: ApplyEditRequest) {
    const edit = this.toolsService.applyEdit(body.workspaceId, body.editId);
    return { success: true, path: edit.path };
  }

  @Post("reject")
  reject(@Body() body: { editId: string }) {
    return this.toolsService.rejectEdit(body.editId);
  }
}
