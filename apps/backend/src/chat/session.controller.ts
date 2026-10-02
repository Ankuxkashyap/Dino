import { Body, Controller, Get, Post, Query, Param, UseGuards } from "@nestjs/common";
import type { CreateChatSessionRequest } from "@ai-agent/shared-types";
import { ChatService } from "./chat.service";
import { AuthGuard, type AuthenticatedUser } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";

@Controller("sessions")
@UseGuards(AuthGuard)
export class SessionController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  create(@Body() body: CreateChatSessionRequest, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.createSession(body.workspaceId, user.id);
  }

  @Get()
  list(@Query("workspaceId") workspaceId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.listSessions(workspaceId, user.id);
  }

  @Get(":sessionId")
  get(@Param("sessionId") sessionId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.chatService.getSessionDetails(sessionId, user.id);
  }
}
