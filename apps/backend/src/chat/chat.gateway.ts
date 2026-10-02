import { Logger } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";
import { AuthService } from "../auth/auth.service";

@WebSocketGateway({
  cors: {
    origin:
      process.env.NODE_ENV === "production"
        ? [process.env.FRONTEND_ORIGIN ?? "http://localhost:3000"]
        : [process.env.FRONTEND_ORIGIN ?? "http://localhost:3000", "http://localhost:3001"],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayDisconnect {
  @WebSocketServer() server!: Server;

  // client.id -> sessionId, so we know which room to clean up on disconnect
  private clientSessions = new Map<string, string>();
  private clientUsers = new Map<string, string>();
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly authService: AuthService,
  ) {}

  @SubscribeMessage("join")
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string },
  ) {
    const user = await this.authService.getUserFromCookie(client.request.headers.cookie);
    if (!user) return { status: "unauthorized" };
    if (!(await this.chatService.hasSession(payload.sessionId, user.id)))
      return { status: "not_found" };
    const previous = this.clientSessions.get(client.id);
    if (previous) await client.leave(previous);
    await client.join(payload.sessionId);
    this.clientSessions.set(client.id, payload.sessionId);
    this.clientUsers.set(client.id, user.id);
    return { status: "joined", sessionId: payload.sessionId };
  }

  @SubscribeMessage("message")
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { workspaceId: string; sessionId: string; message: string },
  ) {
    const { workspaceId, sessionId, message } = payload;
    const ownerId = this.clientUsers.get(client.id);
    const user = await this.authService.getUserFromCookie(client.request.headers.cookie);
    if (
      !ownerId ||
      !user ||
      user.id !== ownerId ||
      this.clientSessions.get(client.id) !== sessionId
    ) {
      client.emit("error", { message: "Join this chat session before sending a message." });
      return;
    }

    // ack immediately so the client knows the request was received
    client.emit("ack", { status: "processing" });

    try {
      const result = await this.chatService.sendMessage(
        workspaceId,
        sessionId,
        message,
        ownerId,
        (event) => this.server.to(sessionId).emit("progress", event),
      );
      this.server.to(sessionId).emit("final", result);
    } catch (err) {
      this.server.to(sessionId).emit("error", { message: (err as Error).message });
    }
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.clientSessions.delete(client.id);
    this.clientUsers.delete(client.id);
  }
}
