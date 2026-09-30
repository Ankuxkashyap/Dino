import { Injectable } from "@nestjs/common";

// Minimal DeepSeek chat-completions client. DeepSeek's API is OpenAI-compatible,
// so this shape mirrors the standard chat/completions + tools request format.

interface DeepSeekToolDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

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

const TOOL_DEFINITIONS: DeepSeekToolDef[] = [
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read the contents of a file in the workspace.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_directory",
      description: "List files and folders at a path in the workspace.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_edit",
      description:
        "Propose a change to a file. This does NOT write to disk immediately " +
        "the user must accept the diff first.",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string" },
          newContent: { type: "string" },
          reason: { type: "string" },
        },
        required: ["path", "newContent", "reason"],
      },
    },
  },
];

@Injectable()
export class DeepSeekService {
  private readonly apiKey = process.env.OPENROUTER_API_KEY ?? "";
  private readonly baseUrl = "https://openrouter.ai/api/v1";

  async chat(messages: DeepSeekMessage[]) {
    if (!this.apiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is not set. Add it to your .env file.",
      );
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
        messages,
        tools: TOOL_DEFINITIONS,
        tool_choice: "auto",
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("OpenRouter API error response:", data);
      throw new Error(
        `OpenRouter API error (${response.status}): ${
          data?.error?.message ?? JSON.stringify(data)
        }`,
      );
    }

    // OpenRouter can return HTTP 200 with an error object in the body
    // (e.g. invalid/retired model slug, provider-side failure) — catch
    // that here instead of letting a downstream `.choices[0]` crash.
    if (!data || data.error) {
      console.error("OpenRouter returned an error payload with 200 OK:", data);
      throw new Error(
        `OpenRouter error: ${data?.error?.message ?? "Unknown error, no choices returned"}`,
      );
    }

    if (!Array.isArray(data.choices) || !data.choices[0]) {
      console.error("Unexpected OpenRouter response shape:", data);
      throw new Error("OpenRouter response missing 'choices' array");
    }

    return data;
  }
}
