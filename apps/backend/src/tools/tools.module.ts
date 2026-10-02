import { Module } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import { ToolsController } from "./tools.controller";
import { DirectoryController } from "./directory.controller";
import { WorkspaceModule } from "../workspace/workspace.module";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [WorkspaceModule, AuthModule],
  controllers: [ToolsController, DirectoryController],
  providers: [ToolsService],
  exports: [ToolsService],
})
export class ToolsModule {}
