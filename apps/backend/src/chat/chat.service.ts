import { Injectable } from "@nestjs/common";
import { v4 as uuid } from "uuid";
import type {
  ChatMessage,
  ProposedEdit,
  SendMessageResponse,
} from "@ai-agent/shared-types";
import { DeepSeekService } from "../llm/deepseek.service";
import { ToolsService } from "../tools/tools.service";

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
  // Session id -> conversation history. In-memory for this starter.
  private sessions = new Map<string, DeepSeekMessage[]>();

  constructor(
    private readonly deepSeek: DeepSeekService,
    private readonly tools: ToolsService,
  ) {}

  private getSession(sessionId: string): DeepSeekMessage[] {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, [
        { role: "system", content: SYSTEM_PROMPT },
      ]);
    }
    return this.sessions.get(sessionId)!;
  }

  /**
   * Runs a single tool call and returns its output as a string.
   * Wrapped so it can be safely used inside Promise.all even though
   * the underlying ToolsService methods are currently synchronous.
   */
  private async runTool(
    workspaceId: string,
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
          output = await Promise.resolve(
            this.tools.readFile(workspaceId, args),
          );
        } else if (call.function.name === "list_directory") {
          const entries = await Promise.resolve(
            this.tools.listDirectory(workspaceId, args),
          );
          output = entries.join("\n");
        } else if (call.function.name === "propose_edit") {
          const edit = await Promise.resolve(
            this.tools.proposeEdit(workspaceId, args),
          );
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
    onProgress?: (event: ChatProgressEvent) => void,
  ): Promise<SendMessageResponse> {
    const history = this.getSession(sessionId);
    history.push({ role: "user", content: userMessage });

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
      console.log(
        "Raw DeepSeek response:",
        JSON.stringify(completion, null, 2),
      );
      const choice = completion.choices[0];
      const llmMs = Date.now() - t0;

      const message = choice.message;

      const toolNames = message.tool_calls?.map((c: any) => c.function.name);
      console.log(
        `[turn ${turn}] LLM call: ${llmMs}ms | history: ${JSON.stringify(history).length} chars | calls: ${toolNames ?? "final answer"}`,
      );

      history.push(message);

      const toolCalls: ToolCall[] = message.tool_calls ?? [];
      if (toolCalls.length === 0) {
        onProgress?.({ turn, status: "final_answer" });
        const reply: ChatMessage = {
          id: uuid(),
          role: "assistant",
          content: message.content ?? "",
          createdAt: new Date().toISOString(),
        };
        return { reply, proposedEdits };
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
          this.runTool(workspaceId, call, seenCalls, proposedEdits),
        ),
      );
      console.log(`[turn ${turn}] tool calls took ${Date.now() - t1}ms`);

      for (const result of results) {
        history.push({ role: "tool", ...result });
      }
    }

    throw new Error("Agent loop exceeded max turns without a final answer.");
  }

  getHistory(sessionId: string): DeepSeekMessage[] {
    return this.getSession(sessionId);
  }
}
