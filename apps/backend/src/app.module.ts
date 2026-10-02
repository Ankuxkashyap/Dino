import { Module } from "@nestjs/common";
import { WorkspaceModule } from "./workspace/workspace.module";
import { ToolsModule } from "./tools/tools.module";
import { ChatModule } from "./chat/chat.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";

@Module({
  imports: [PrismaModule, AuthModule, WorkspaceModule, ToolsModule, ChatModule],
})
export class AppModule {}
