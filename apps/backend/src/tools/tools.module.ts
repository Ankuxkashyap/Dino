import { Module } from "@nestjs/common";
import { ToolsService } from "./tools.service";
import { ToolsController } from "./tools.controller";
import { DirectoryController } from "./directory.controller";
import { WorkspaceModule } from "../workspace/workspace.module";

@Module({
  imports: [WorkspaceModule],
  controllers: [ToolsController, DirectoryController],
  providers: [ToolsService],
  exports: [ToolsService],
})
export class ToolsModule {}
