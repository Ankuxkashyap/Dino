import { Module } from "@nestjs/common";
import { ChatService } from "./chat.service";
import { ChatController } from "./chat.controller";
import { ToolsModule } from "../tools/tools.module";
import { DeepSeekService } from "../llm/deepseek.service";
import { ChatGateway } from "./chat.gateway";
import { SessionController } from "./session.controller";

@Module({
  imports: [ToolsModule],
  controllers: [ChatController, SessionController],
  providers: [ChatService, DeepSeekService, ChatGateway],
})
export class ChatModule {}
