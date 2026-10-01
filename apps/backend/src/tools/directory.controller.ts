import { Body, Controller, Post } from "@nestjs/common";
import { ToolsService } from "./tools.service";

@Controller("tools")
export class DirectoryController {
  constructor(private readonly toolsService: ToolsService) {}

  @Post("list-directory")
  listDirectory(@Body() body: { workspaceId: string; path?: string }) {
    return this.toolsService.listDirectory(body.workspaceId, {
      path: body.path ?? "",
    });
  }
}
