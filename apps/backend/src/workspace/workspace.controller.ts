import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { WorkspaceService } from "./workspace.service";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthenticatedUser } from "../auth/auth.guard";

@Controller("workspaces")
@UseGuards(AuthGuard)
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Post()
  register(
    @Body() body: { rootPath: string; name: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workspaceService.register(user.id, body.rootPath, body.name);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.workspaceService.list(user.id);
  }
}
