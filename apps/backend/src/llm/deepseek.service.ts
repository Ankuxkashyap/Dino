import { Injectable, Logger } from "@nestjs/common";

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class DeepSeekService {
  private readonly logger = new Logger(DeepSeekService.name);
  private readonly apiKey = process.env.OPENROUTER_API_KEY ?? "";
  private readonly baseUrl = "https://openrouter.ai/api/v1";

  // OpenRouter tries these in order if one fails or is overloaded.
  // All free: no paid model here, so you can never be billed.
  // Override with OPENROUTER_MODELS="a,b,c" in your .env file.
  private readonly models = (
    process.env.OPENROUTER_MODELS ??
    "nvidia/nemotron-3-ultra-550b-a55b:free," +
      "nvidia/nemotron-3-super-120b-a12b:free," +
      "thinkingmachines/inkling:free"
  )
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  private readonly maxTokens = Number(process.env.OPENROUTER_MAX_TOKENS ?? 4096);
  private readonly maxRetries = 4;

  async chat(messages: DeepSeekMessage[]) {
    if (!this.apiKey) {
      throw new Error("OPENROUTER_API_KEY is not set. Add it to your .env file.");
    }

    let lastError = "Unknown error";

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      let response: Response;

      // Network-level failures (dropped connection, DNS) are retryable too.
      try {
        response = await fetch(`${this.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            models: this.models,
            messages,
            tools: TOOL_DEFINITIONS,
            tool_choice: "auto",
            max_tokens: this.maxTokens,
            provider: { allow_fallbacks: true },
          }),
        });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (attempt < this.maxRetries) {
          const delay = this.backoff(attempt);
          this.logger.warn(
            `Network error (${lastError}). Retry ${attempt + 1}/${this.maxRetries} in ${Math.round(delay)}ms`,
          );
          await sleep(delay);
          continue;
        }
        throw new Error(`OpenRouter network error: ${lastError}`);
      }

      const data = await response.json().catch(() => null);

      // Retryable: rate limit or transient server error.
      const retryable = response.status === 429 || response.status >= 500;

      // OpenRouter can return HTTP 200 with an error object in the body
      // (e.g. "Service temporarily overloaded" from the provider).
      const bodyError = response.ok && (!data || data.error);
      const bodyRetryable = bodyError && [429, 502, 503, 504].includes(Number(data?.error?.code));

      // Success path.
      if (response.ok && !bodyError) {
        if (!Array.isArray(data.choices) || !data.choices[0]) {
          this.logger.error("Unexpected OpenRouter response shape", data);
          throw new Error("OpenRouter response missing 'choices' array");
        }
        return data;
      }

      lastError = data?.error?.message ?? JSON.stringify(data);

      if ((retryable || bodyRetryable) && attempt < this.maxRetries) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const delay = retryAfter ? retryAfter * 1000 : this.backoff(attempt);

        this.logger.warn(
          `OpenRouter ${response.status} (${lastError}). Retry ${attempt + 1}/${this.maxRetries} in ${Math.round(delay)}ms`,
        );
        await sleep(delay);
        continue;
      }

      this.logger.error("OpenRouter API error response:", data);
      throw new Error(`OpenRouter API error (${response.status}): ${lastError}`);
    }

    throw new Error(`OpenRouter failed after retries: ${lastError}`);
  }

  private backoff(attempt: number): number {
    return Math.min(1000 * 2 ** attempt, 15000) + Math.random() * 500;
  }
}
