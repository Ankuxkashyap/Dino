import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import type {
  ChatMessage,
  ChatSessionDetails,
  ChatSessionSummary,
  ProposedEdit,
  SendMessageResponse,
} from "@ai-agent/shared-types";
import { DeepSeekService } from "../llm/deepseek.service";
import { ToolsService } from "../tools/tools.service";
import { PrismaService } from "../prisma/prisma.service";

interface DeepSeekMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
}

type ToolCall = NonNullable<DeepSeekMessage["tool_calls"]>[number];
export interface ChatProgressEvent {
  turn: number;
  status: "thinking" | "tool_call" | "final_answer";
  detail?: string;
}

const SYSTEM_PROMPT = `You are a coding assistant with access to a workspace.
Use read_file and list_directory to understand the codebase before making changes.
Use propose_edit to suggest a change. It stages a diff for human review, it does not
write to disk directly. Never guess at file contents you have not read.`;

const MAX_TURNS = 8;
const WARN_TURN = 6;

@Injectable()
export class ChatService {
  private readonly activeSessions = new Set<string>();
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly deepSeek: DeepSeekService,
    private readonly tools: ToolsService,
    private readonly prisma: PrismaService,
  ) {}

  private toSummary(session: {
    id: string;
    workspaceId: string;
    title: string;
    createdAt: Date;
    updatedAt: Date;
  }): ChatSessionSummary {
    return {
      ...session,
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
    };
  }

  private toMessage(message: {
    id: string;
    role: string;
    content: string;
    createdAt: Date;
  }): ChatMessage {
    return {
      id: message.id,
      role: message.role as ChatMessage["role"],
      content: message.content,
      createdAt: message.createdAt.toISOString(),
    };
  }

  async createSession(workspaceId: string, ownerId: string): Promise<ChatSessionSummary> {
    const workspace = await this.prisma.workspace.findFirst({
      where: { id: workspaceId, ownerId },
    });
    if (!workspace) throw new NotFoundException(`Workspace not found: ${workspaceId}`);
    const session = await this.prisma.chatSession.create({ data: { workspaceId } });
    return this.toSummary(session);
  }

  async listSessions(workspaceId: string, ownerId: string): Promise<ChatSessionSummary[]> {
    const workspace = await this.prisma.workspace.findFirst({
      where: { id: workspaceId, ownerId },
    });
    if (!workspace) throw new NotFoundException(`Workspace not found: ${workspaceId}`);
    const sessions = await this.prisma.chatSession.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
    });
    return sessions.map((session) => this.toSummary(session));
  }

  async getSessionDetails(sessionId: string, ownerId: string): Promise<ChatSessionDetails> {
    const session = await this.prisma.chatSession.findFirst({
      where: { id: sessionId, workspace: { ownerId } },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        edits: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!session) throw new NotFoundException(`Chat session not found: ${sessionId}`);

    return {
      session: this.toSummary(session),
      messages: session.messages.map((message) => this.toMessage(message)),
      proposedEdits: session.edits.map((edit) => ({
        id: edit.id,
        path: edit.path,
        originalContent: edit.originalContent,
        newContent: edit.newContent,
        reason: edit.reason,
        status: edit.status as ProposedEdit["status"],
      })),
    };
  }

  async hasSession(sessionId: string, ownerId: string): Promise<boolean> {
    return (
      (await this.prisma.chatSession.count({ where: { id: sessionId, workspace: { ownerId } } })) >
      0
    );
  }

  /**
   * Runs a single tool call and returns its output as a string.
   * Wrapped so it can be safely used inside Promise.all even though
   * the underlying ToolsService methods are currently synchronous.
   */
  private async runTool(
    workspaceId: string,
    sessionId: string,
    call: NonNullable<DeepSeekMessage["tool_calls"]>[number],
    seenCalls: Set<string>,
    proposedEdits: ProposedEdit[],
  ): Promise<{ tool_call_id: string; content: string }> {
    const args = JSON.parse(call.function.arguments || "{}");
    const callSignature = `${call.function.name}:${call.function.arguments}`;
    let output = "";

    try {
      if (seenCalls.has(callSignature)) {
        output =
          "You already called this exact tool with these exact arguments. The result was already provided earlier in this conversation — use it, or try something different.";
      } else {
        seenCalls.add(callSignature);

        if (call.function.name === "read_file") {
          output = await Promise.resolve(this.tools.readFile(workspaceId, args));
        } else if (call.function.name === "list_directory") {
          const entries = await Promise.resolve(this.tools.listDirectory(workspaceId, args));
          output = entries.join("\n");
        } else if (call.function.name === "propose_edit") {
          const edit = await this.tools.proposeEdit(workspaceId, sessionId, args);
          proposedEdits.push(edit);
          output = `Edit staged with id ${edit.id}, waiting for user approval.`;
        } else {
          output = `Unknown tool: ${call.function.name}`;
        }
      }
    } catch (error) {
      output = `Error: ${(error as Error).message}`;
    }

    return { tool_call_id: call.id, content: output };
  }

  async sendMessage(
    workspaceId: string,
    sessionId: string,
    userMessage: string,
    ownerId: string,
    onProgress?: (event: ChatProgressEvent) => void,
  ): Promise<SendMessageResponse> {
    const session = await this.prisma.chatSession.findFirst({
      where: { id: sessionId, workspaceId, workspace: { ownerId } },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!session) throw new NotFoundException("Chat session not found in this workspace.");
    if (this.activeSessions.has(sessionId)) {
      throw new ConflictException("A response is already being generated for this chat.");
    }

    this.activeSessions.add(sessionId);
    try {
      const history: DeepSeekMessage[] = [
        { role: "system", content: SYSTEM_PROMPT },
        ...session.messages
          .filter((item) => item.role === "user" || item.role === "assistant")
          .map((item) => ({
            role: item.role as "user" | "assistant",
            content: item.content,
          })),
        { role: "user", content: userMessage },
      ];
      const [savedUserMessage] = await this.prisma.$transaction([
        this.prisma.message.create({ data: { sessionId, role: "user", content: userMessage } }),
        this.prisma.chatSession.update({
          where: { id: sessionId },
          data: {
            updatedAt: new Date(),
            ...(session.title === "New chat" ? { title: userMessage.slice(0, 32) } : {}),
          },
        }),
      ]);

      const proposedEdits: ProposedEdit[] = [];
      const seenCalls = new Set<string>();

      for (let turn = 0; turn < MAX_TURNS; turn++) {
        if (turn === WARN_TURN) {
          history.push({
            role: "user",
            content:
              "You're running low on turns. Based on everything you've read so far, give your final answer now instead of calling more tools.",
          });
        }

        onProgress?.({ turn, status: "thinking" });

        const t0 = Date.now();
        const completion = await this.deepSeek.chat(history);
        const choice = completion.choices[0];
        const llmMs = Date.now() - t0;

        const message = choice.message;

        const toolNames = message.tool_calls?.map((call: ToolCall) => call.function.name);
        this.logger.log(
          `[turn ${turn}] LLM call: ${llmMs}ms | history: ${JSON.stringify(history).length} chars | calls: ${toolNames ?? "final answer"}`,
        );

        history.push(message);

        const toolCalls: ToolCall[] = message.tool_calls ?? [];
        if (toolCalls.length === 0) {
          onProgress?.({ turn, status: "final_answer" });
          const savedReply = await this.prisma.message.create({
            data: { sessionId, role: "assistant", content: message.content ?? "" },
          });
          await this.prisma.chatSession.update({
            where: { id: sessionId },
            data: { updatedAt: new Date() },
          });
          const reply = this.toMessage(savedReply);
          return { userMessage: this.toMessage(savedUserMessage), reply, proposedEdits };
        }

        onProgress?.({
          turn,
          status: "tool_call",
          detail: toolCalls.map((c) => c.function.name).join(", "),
        });

        // Run all tool calls from this turn in parallel instead of
        // one at a time — they're independent reads/proposals within
        // a single model turn.
        const t1 = Date.now();
        const results = await Promise.all(
          toolCalls.map((call) =>
            this.runTool(workspaceId, sessionId, call, seenCalls, proposedEdits),
          ),
        );
        this.logger.log(`[turn ${turn}] tool calls took ${Date.now() - t1}ms`);

        for (const result of results) {
          history.push({ role: "tool", ...result });
        }
      }

      throw new Error("Agent loop exceeded max turns without a final answer.");
    } finally {
      this.activeSessions.delete(sessionId);
    }
  }
}
