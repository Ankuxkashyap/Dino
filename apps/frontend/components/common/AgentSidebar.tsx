"use client";

import { useEffect, useState } from "react";
import { Bot, FileCode2, Folder, FolderOpen, LogOut, Plus, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChatStore } from "@/stores/store";
import { listWorkspaceFiles, logout } from "@/lib/apis/api";

export default function AgentSidebar({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pathInput, setPathInput] = useState("");
  const [fileState, setFileState] = useState<{
    workspaceId: string;
    entries?: string[];
    error?: string;
  } | null>(null);
  const workspace = useChatStore((state) => state.workspace);
  const workspaces = useChatStore((state) => state.workspaces);
  const chats = useChatStore((state) => state.chats);
  const loadWorkspaces = useChatStore((state) => state.loadWorkspaces);
  const selectWorkspace = useChatStore((state) => state.selectWorkspace);
  const startNewChat = useChatStore((state) => state.startNewChat);
  const selectChat = useChatStore((state) => state.selectChat);
  const createWorkspace = useChatStore((state) => state.createWorkspace);
  const workspaceLoading = useChatStore((state) => state.workspaceLoading);
  const workspaceError = useChatStore((state) => state.workspaceError);
  const activeSessionId = useChatStore((state) => state.sessionId);

  const signOut = async () => {
    try {
      await logout();
      useChatStore.getState().reset();
      router.replace("/login");
    } catch (error) {
      console.error("Could not sign out", error);
    }
  };

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);
  useEffect(() => {
    let cancelled = false;
    if (!workspace?.id) return;
    listWorkspaceFiles(workspace.id)
      .then((items) => {
        if (!cancelled) setFileState({ workspaceId: workspace.id, entries: items });
      })
      .catch((error) => {
        if (!cancelled)
          setFileState({ workspaceId: workspace.id, error: (error as Error).message });
      });
    return () => {
      cancelled = true;
    };
  }, [workspace?.id]);
  const filesLoading = Boolean(workspace && fileState?.workspaceId !== workspace.id);
  const filesError = fileState?.workspaceId === workspace?.id ? fileState?.error : null;
  const files = fileState?.workspaceId === workspace?.id ? (fileState?.entries ?? []) : [];

  const connectWorkspace = async () => {
    const path = pathInput.trim();
    const name =
      path
        .replace(/[\\/]+$/, "")
        .split(/[\\/]/)
        .pop() || "workspace";
    await createWorkspace(path, name);
    if (!useChatStore.getState().workspaceError) {
      setDialogOpen(false);
      setPathInput("");
    }
  };

  return (
    <>
      <aside
        className={
          mobile
            ? "flex h-full w-full flex-col overflow-hidden bg-[#111318] text-[#e5e7eb]"
            : "hidden h-dvh w-[286px] min-w-[286px] flex-none flex-col overflow-hidden border-r border-[#252830] bg-[#111318] text-[#e5e7eb] lg:flex"
        }
      >
        <div className="flex h-14 items-center justify-between border-b border-[#252830] px-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-emerald-400 text-[#0d1712]">
              <Bot size={16} />
            </span>
            Dino <span className="text-[10px] font-normal text-[#7f8794]">LOCAL AGENT</span>
          </div>
          {mobile && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close navigation"
              onClick={() => setDialogOpen(false)}
            >
              <X size={16} />
            </Button>
          )}
        </div>
        <ScrollArea className="min-w-0 flex-1 px-3 py-4">
          <div className="flex flex-col gap-6">
            <Button
              onClick={() => (workspace ? void startNewChat() : setDialogOpen(true))}
              className="h-9 w-full justify-start gap-2 rounded-lg bg-[#20242c] text-[#f3f4f6] hover:bg-[#2a303a]"
              size="sm"
            >
              <Plus size={15} />
              New chat
            </Button>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#777f8c]" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter workspaces"
                aria-label="Filter workspaces"
                className="h-9 border-[#292e37] bg-[#181b21] pl-9 text-sm text-[#e5e7eb] placeholder:text-[#717986]"
              />
            </div>
            <section>
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7f8794]">
                  Workspaces
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 text-[#89919d] hover:text-white"
                  aria-label="Add workspace"
                  onClick={() => setDialogOpen(true)}
                >
                  <Plus size={14} />
                </Button>
              </div>
              {workspaces
                .filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
                .map((item) => (
                  <Button
                    key={item.id}
                    variant="ghost"
                    onClick={() => void selectWorkspace(item)}
                    className={`h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-left text-[13px] ${workspace?.id === item.id ? "bg-[#20242c] text-white hover:bg-[#252a33]" : "text-[#adb3bd] hover:bg-[#1b1f26] hover:text-white"}`}
                  >
                    <Folder
                      size={15}
                      className={workspace?.id === item.id ? "text-emerald-300" : "text-[#8b93a0]"}
                    />
                    <span className="truncate">{item.name}</span>
                  </Button>
                ))}
              {!workspaces.length && (
                <p className="px-2 py-2 text-xs text-[#7f8794]">
                  No workspaces yet. Connect a project folder to begin.
                </p>
              )}
            </section>
            <section>
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7f8794]">
                  Explorer
                </p>
                {workspace && <FolderOpen size={14} className="text-[#737b88]" />}
              </div>
              {!workspace && (
                <p className="px-2 py-2 text-xs text-[#7f8794]">
                  Select a workspace to browse its files.
                </p>
              )}
              {filesLoading && <p className="px-2 py-2 text-xs text-[#7f8794]">Loading files…</p>}
              {filesError && (
                <p role="alert" className="px-2 py-2 text-xs text-rose-300">
                  Could not load files.
                </p>
              )}
              {files.slice(0, 40).map((entry) => (
                <div
                  key={entry}
                  title={entry}
                  className="flex h-7 items-center gap-2 px-2.5 text-xs text-[#aab1bc]"
                >
                  {entry.endsWith("/") ? (
                    <Folder size={13} className="shrink-0 text-[#8a94a3]" />
                  ) : (
                    <FileCode2 size={13} className="shrink-0 text-[#77808d]" />
                  )}
                  <span className="truncate">{entry.replace(/\/$/, "")}</span>
                </div>
              ))}
            </section>
            <section>
              <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7f8794]">
                Chats
              </p>
              {workspace ? (
                chats
                  .filter(
                    (chat) =>
                      chat.workspaceId === workspace.id &&
                      chat.title.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((chat) => (
                    <Button
                      key={chat.sessionId}
                      variant="ghost"
                      onClick={() => selectChat(chat.sessionId)}
                      className={`h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-left text-[13px] ${chat.sessionId === activeSessionId ? "bg-[#20242c] text-white" : "text-[#aeb5bf] hover:bg-[#1b1f26] hover:text-white"}`}
                    >
                      <Bot size={14} className="shrink-0 text-emerald-300" />
                      <span className="truncate">{chat.title}</span>
                    </Button>
                  ))
              ) : (
                <p className="px-2 py-2 text-xs text-[#7f8794]">
                  Select a workspace to start a chat.
                </p>
              )}
            </section>
          </div>
        </ScrollArea>
        <div className="border-t border-[#252830] p-3">
          <Button
            variant="ghost"
            className="h-9 w-full justify-start gap-2.5 px-2 text-xs text-[#9198a4]"
            onClick={() => setDialogOpen(true)}
          >
            <Plus size={14} />
            <span className="flex-1 text-left">Connect a workspace</span>
          </Button>
          <Button
            variant="ghost"
            className="mt-1 h-9 w-full justify-start gap-2.5 px-2 text-xs text-[#9198a4] hover:text-white"
            onClick={() => void signOut()}
          >
            <LogOut size={14} />
            <span className="flex-1 text-left">Sign out</span>
          </Button>
        </div>
      </aside>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect a workspace</DialogTitle>
            <DialogDescription>
              Enter an existing project folder on the machine running the backend.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <label htmlFor="workspace-path" className="text-sm font-medium">
              Project path
            </label>
            <Input
              id="workspace-path"
              value={pathInput}
              onChange={(event) => setPathInput(event.target.value)}
              placeholder="D:\\projects\\my-app or /home/me/my-app"
            />
          </div>
          {workspaceError && (
            <p role="alert" className="text-sm text-destructive">
              {workspaceError}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={connectWorkspace} disabled={!pathInput.trim() || workspaceLoading}>
              {workspaceLoading ? "Connecting…" : "Connect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
