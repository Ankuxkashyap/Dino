import { Body, Controller, Get, Post } from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";

@Controller("workspaces")
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Post()
  register(@Body() body: { rootPath: string; name: string }) {
    return this.workspaceService.register(body.rootPath, body.name);
  }

  @Get()
  list() {
    return this.workspaceService.list();
  }
}
