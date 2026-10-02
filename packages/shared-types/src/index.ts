// Shared contract between the NestJS backend and the web frontend.
// Both apps import from "@ai-agent/shared-types" so the shapes never drift apart.

export interface WorkspaceConfig {
  id: string;
  rootPath: string; // absolute path on disk, backend enforces all ops stay inside this
  name: string;
}

export type ToolName = "read_file" | "list_directory" | "propose_edit";

export interface ReadFileArgs {
  path: string; // relative to workspace root
}

export interface ListDirectoryArgs {
  path: string; // relative to workspace root, "" for root
}

export interface ProposeEditArgs {
  path: string; // relative to workspace root
  newContent: string;
  reason: string; // short explanation the model gives for the change
}

export interface ToolCall {
  id: string;
  name: ToolName;
  args: ReadFileArgs | ListDirectoryArgs | ProposeEditArgs;
}

export interface ToolResult {
  toolCallId: string;
  output: string;
}

export interface ProposedEdit {
  id: string;
  path: string;
  originalContent: string;
  newContent: string;
  reason: string;
  status: "pending" | "accepted" | "rejected";
}

export type ChatRole = "user" | "assistant" | "system" | "tool";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

export interface ChatSessionSummary {
  id: string;
  workspaceId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionDetails {
  session: ChatSessionSummary;
  messages: ChatMessage[];
  proposedEdits: ProposedEdit[];
}

export interface CreateChatSessionRequest {
  workspaceId: string;
}

export interface SendMessageRequest {
  workspaceId: string;
  sessionId: string;
  message: string;
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  reply: ChatMessage;
  proposedEdits: ProposedEdit[];
}

export interface ApplyEditRequest {
  workspaceId: string;
  editId: string;
}

export interface ApplyEditResponse {
  success: boolean;
  path: string;
}

export interface RejectEditRequest {
  workspaceId: string;
  editId: string;
}
