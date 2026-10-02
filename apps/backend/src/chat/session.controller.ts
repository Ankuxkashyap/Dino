import { Body, Controller, Get, Post, Query, Param } from "@nestjs/common";
import type { CreateChatSessionRequest } from "@ai-agent/shared-types";
import { ChatService } from "./chat.service";

@Controller("sessions")
export class SessionController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  create(@Body() body: CreateChatSessionRequest) {
    return this.chatService.createSession(body.workspaceId);
  }

  @Get()
  list(@Query("workspaceId") workspaceId: string) {
    return this.chatService.listSessions(workspaceId);
  }

  @Get(":sessionId")
  get(@Param("sessionId") sessionId: string) {
    return this.chatService.getSessionDetails(sessionId);
  }
}
