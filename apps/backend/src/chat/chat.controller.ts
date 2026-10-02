import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ChatService } from "./chat.service";
import type { SendMessageRequest } from "@ai-agent/shared-types";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";

@Controller("chat")
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post("send")
  send(@Body() body: SendMessageRequest, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.sendMessage(body.workspaceId, body.sessionId, body.message, user.id);
  }
}
