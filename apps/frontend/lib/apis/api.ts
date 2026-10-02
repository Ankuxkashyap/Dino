import type {
  SendMessageRequest,
  SendMessageResponse,
  WorkspaceConfig,
  ApplyEditRequest,
  ApplyEditResponse,
  ChatSessionSummary,
  ChatSessionDetails,
} from "@ai-agent/shared-types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const res = await fetch(`${API_BASE}/auth/me`, { credentials: "include", cache: "no-store" });
  if (!res.ok) throw new Error(await res.text());
  const result = (await res.json()) as { user: CurrentUser | null };
  return result.user;
}

export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function registerWorkspace(rootPath: string, name: string): Promise<WorkspaceConfig> {
  const res = await fetch(`${API_BASE}/workspaces`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rootPath, name }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listWorkspaces(): Promise<WorkspaceConfig[]> {
  const res = await fetch(`${API_BASE}/workspaces`, { credentials: "include" });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listWorkspaceFiles(workspaceId: string, path = ""): Promise<string[]> {
  const res = await fetch(`${API_BASE}/tools/list-directory`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId, path }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function sendMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
  const res = await fetch(`${API_BASE}/chat/send`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function applyEdit(request: ApplyEditRequest): Promise<ApplyEditResponse> {
  const res = await fetch(`${API_BASE}/edits/apply`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rejectEdit(workspaceId: string, editId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/edits/reject`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId, editId }),
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function listSessions(workspaceId: string): Promise<ChatSessionSummary[]> {
  const res = await fetch(`${API_BASE}/sessions?workspaceId=${encodeURIComponent(workspaceId)}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createSession(workspaceId: string): Promise<ChatSessionSummary> {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getSession(sessionId: string): Promise<ChatSessionDetails> {
  const res = await fetch(`${API_BASE}/sessions/${encodeURIComponent(sessionId)}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
