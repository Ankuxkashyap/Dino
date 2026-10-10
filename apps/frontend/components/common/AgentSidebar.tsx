"use client";

import { useEffect, useState } from "react";
import { Bot, FileCode2, Folder, FolderOpen, LogOut, Plus, Search } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { listWorkspaceFiles, logout } from "@/lib/apis/api";

export default function AgentSidebar({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [workspacesLoading, setWorkspacesLoading] = useState(true);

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
    let active = true;
    void loadWorkspaces().finally(() => {
      if (active) setWorkspacesLoading(false);
    });
    return () => {
      active = false;
    };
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
  const visibleWorkspaces = workspaces.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  const visibleChats = workspace
    ? chats.filter((chat) => chat.workspaceId === workspace.id && chat.title.toLowerCase().includes(query.toLowerCase()))
    : [];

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
            ? "flex h-full w-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground"
            : "hidden h-dvh w-64 min-w-64 flex-none flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
        }
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <div className="flex items-center gap-3 text-sm font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-foreground text-background">
              <Bot size={16} />
            </span>
            Dino <span className="text-xs font-normal text-muted-foreground">LOCAL AGENT</span>
          </div>
        </div>
        <ScrollArea className="min-w-0 flex-1 px-3 py-4">
          <div className="flex flex-col gap-6">
            <Button
              onClick={() => (workspace ? void startNewChat() : setDialogOpen(true))}
              className="min-h-11 w-full justify-start gap-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80"
              size="sm"
            >
              <Plus size={15} />
              New chat
            </Button>
            <label htmlFor="workspace-filter" className="mb-2 block px-1 text-xs font-medium text-muted-foreground">
              Filter workspaces
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                id="workspace-filter"
                placeholder="Search by name"
                aria-label="Filter workspaces"
                className="h-10 border-input bg-background pl-9 text-sm text-sidebar-foreground placeholder:text-muted-foreground"
              />
            </div>
            <section>
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Workspaces
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-muted-foreground hover:text-foreground"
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
                    className={`min-h-11 w-full justify-start gap-3 rounded-lg px-3 text-left text-sm ${workspace?.id === item.id ? "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}
                  >
                    <Folder
                      size={15}
                      className={workspace?.id === item.id ? "text-primary" : "text-muted-foreground"}
                    />
                    <span className="truncate">{item.name}</span>
                  </Button>
                ))}
              {workspaceError && !dialogOpen && (
                <p role="alert" className="px-2 py-2 text-xs text-destructive">
                  Could not load workspace data.
                </p>
              )}
              {workspacesLoading && (
                <div role="status" aria-label="Loading workspaces" className="space-y-2 px-2 py-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-4/5" />
                </div>
              )}
              {!workspaceError && !workspacesLoading && !visibleWorkspaces.length && (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  {workspaces.length ? "No workspaces match your filter." : "No workspaces yet. Connect a project folder to begin."}
                </p>
              )}
            </section>
            <section>
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Explorer
                </p>
                {workspace && <FolderOpen size={14} className="text-muted-foreground" />}
              </div>
              {!workspace && (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  Select a workspace to browse its files.
                </p>
              )}
              {filesLoading && (
                <div role="status" aria-label="Loading project files" className="space-y-2 px-2 py-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              )}
              {filesError && (
                <p role="alert" className="px-2 py-2 text-xs text-destructive">
                  Could not load files.
                </p>
              )}
              {workspace && !filesLoading && !filesError && !files.length && (
                <p className="px-2 py-2 text-xs text-muted-foreground">No files found in this folder.</p>
              )}

              {files.slice(0, 40).map((entry) => (
                <div
                  key={entry}
                  title={entry}
                  className="flex h-8 items-center gap-2 px-3 text-xs text-sidebar-foreground"
                >
                  {entry.endsWith("/") ? (
                    <Folder size={13} className="shrink-0 text-muted-foreground" />
                  ) : (
                    <FileCode2 size={13} className="shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate">{entry.replace(/\/$/, "")}</span>
                </div>
              ))}
            </section>
            <section>
              <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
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
                      className={`min-h-11 w-full justify-start gap-3 rounded-lg px-3 text-left text-sm ${chat.sessionId === activeSessionId ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}
                    >
                      <Bot size={14} className="shrink-0 text-muted-foreground" />
                      <span className="truncate">{chat.title}</span>
                    </Button>
                  ))
              ) : (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  Select a workspace to start a chat.
                </p>
              )}
              {workspace && !visibleChats.length && (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  {chats.some((chat) => chat.workspaceId === workspace.id) ? "No chats match your filter." : "No chats yet. Start a new chat above."}
                </p>
              )}
            </section>
          </div>
        </ScrollArea>
        <div className="border-t border-sidebar-border p-3">
          <Button
            variant="ghost"
            className="min-h-11 w-full justify-start gap-3 px-2 text-sm text-muted-foreground"
            onClick={() => setDialogOpen(true)}
          >
            <Plus size={14} />
            <span className="flex-1 text-left">Connect a workspace</span>
          </Button>
          <Button
            variant="ghost"
            className="mt-1 min-h-11 w-full justify-start gap-3 px-2 text-sm text-muted-foreground hover:text-foreground"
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
            <Button variant="outline" className="min-h-11" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={connectWorkspace}
              disabled={!pathInput.trim() || workspaceLoading}
              className="min-h-11"
            >
              {workspaceLoading ? "Connecting…" : "Connect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
