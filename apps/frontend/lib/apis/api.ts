import type {
  SendMessageRequest,
  SendMessageResponse,
  WorkspaceConfig,
  ApplyEditRequest,
  ApplyEditResponse,
} from "@ai-agent/shared-types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export async function registerWorkspace(rootPath: string, name: string): Promise<WorkspaceConfig> {
  const res = await fetch(`${API_BASE}/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rootPath, name }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listWorkspaces(): Promise<WorkspaceConfig[]> {
  const res = await fetch(`${API_BASE}/workspaces`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listWorkspaceFiles(workspaceId: string, path = ""): Promise<string[]> {
  const res = await fetch(`${API_BASE}/tools/list-directory`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId, path }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function sendMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
  const res = await fetch(`${API_BASE}/chat/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function applyEdit(request: ApplyEditRequest): Promise<ApplyEditResponse> {
  const res = await fetch(`${API_BASE}/edits/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rejectEdit(editId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/edits/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ editId }),
  });
  if (!res.ok) throw new Error(await res.text());
}
