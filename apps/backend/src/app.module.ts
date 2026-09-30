import { Module } from "@nestjs/common";
import { WorkspaceModule } from "./workspace/workspace.module";
import { ToolsModule } from "./tools/tools.module";
import { ChatModule } from "./chat/chat.module";

@Module({
  imports: [WorkspaceModule, ToolsModule, ChatModule],
})
export class AppModule {}
