import { Module } from "@nestjs/common";
import { WorkspaceModule } from "./workspace/workspace.module";
import { ToolsModule } from "./tools/tools.module";
import { ChatModule } from "./chat/chat.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [PrismaModule, WorkspaceModule, ToolsModule, ChatModule],
})
export class AppModule {}
