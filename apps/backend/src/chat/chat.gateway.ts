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

@WebSocketGateway({
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001"],
  },
})
export class ChatGateway implements OnGatewayDisconnect {
  @WebSocketServer() server!: Server;

  // client.id -> sessionId, so we know which room to clean up on disconnect
  private clientSessions = new Map<string, string>();
  private readonly logger = new Logger(ChatGateway.name);

  constructor(private readonly chatService: ChatService) {}

  @SubscribeMessage("join")
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string },
  ) {
    if (!(await this.chatService.hasSession(payload.sessionId))) return { status: "not_found" };
    const previous = this.clientSessions.get(client.id);
    if (previous) await client.leave(previous);
    await client.join(payload.sessionId);
    this.clientSessions.set(client.id, payload.sessionId);
    return { status: "joined", sessionId: payload.sessionId };
  }

  @SubscribeMessage("message")
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { workspaceId: string; sessionId: string; message: string },
  ) {
    const { workspaceId, sessionId, message } = payload;
    if (this.clientSessions.get(client.id) !== sessionId) {
      client.emit("error", { message: "Join this chat session before sending a message." });
      return;
    }

    // ack immediately so the client knows the request was received
    client.emit("ack", { status: "processing" });

    try {
      const result = await this.chatService.sendMessage(workspaceId, sessionId, message, (event) =>
        this.server.to(sessionId).emit("progress", event),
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
  }
}
