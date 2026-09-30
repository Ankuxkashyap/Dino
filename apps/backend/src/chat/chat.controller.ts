import { Body, Controller, Post } from "@nestjs/common";
import { ChatService } from "./chat.service";
import type { SendMessageRequest } from "@ai-agent/shared-types";

@Controller("chat")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post("send")
  send(@Body() body: SendMessageRequest) {
    return this.chatService.sendMessage(
      body.workspaceId,
      body.sessionId,
      body.message,
    );
  }
}
