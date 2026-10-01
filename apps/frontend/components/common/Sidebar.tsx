"use client";

import { useState } from "react";
import {
  ChevronDown,
  Clock3,
  FileText,
  FolderKanban,
  Grid2X2,
  ImageIcon,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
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

const sessions = [
  "SaaS landing page",
  "Personal portfolio refresh",
  "Launch campaign ideas",
  "Mobile onboarding flow",
  "Brand moodboard",
];

export default function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const [query, setQuery] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [pathInput, setPathInput] = useState<string>("");
  const createWorkspace = useChatStore((state) => state.createWorkspace);
  const workspaceLoading = useChatStore((state) => state.workspaceLoading);
  const workspaceError = useChatStore((state) => state.workspaceError);

  const filteredSessions = sessions.filter((session) =>
    session.toLowerCase().includes(query.toLowerCase()),
  );
  const getBaseName = (filePath: string) => {
    const trimmed = filePath.replace(/[\\/]+$/, "");
    const parts = trimmed.split(/[\\/]/);
    return parts.pop() || "workspace";
  };

  const handleCreateWorkspace = async () => {
    await createWorkspace(pathInput.trim(), getBaseName(pathInput.trim()));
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
            ? "flex h-full w-full flex-col overflow-hidden bg-sidebar"
            : "hidden h-dvh w-[280px] min-w-[280px] flex-none flex-col overflow-hidden border-r border-sidebar-border bg-sidebar lg:flex"
        }
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <Button variant="ghost" className="gap-2 px-2 font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>{" "}
            make.design <ChevronDown className="size-4" data-icon="inline-end" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Workspace settings">
            <Settings2 className="size-4" />
          </Button>
        </div>
        <ScrollArea className="min-w-0 flex-1 px-3 py-4">
          <div className="flex flex-col gap-5">
            <Button
              onClick={() => setDialogOpen(true)}
              className="w-full justify-start gap-2 py-5"
              size="sm"
            >
              <Plus className="size-4" data-icon="inline-center" /> New session
            </Button>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search sessions"
                aria-label="Search sessions"
                className="h-9 border-sidebar-border bg-sidebar-accent/40 pl-9 pr-10 text-sm"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                ⌘ /
              </kbd>
            </div>
            <div className="flex flex-col gap-1">
              <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Workspace
              </p>
              {[
                ["Overview", Grid2X2],
                ["All sessions", MessageSquare],
                ["Files", FolderKanban],
                ["Brand kit", WandSparkles],
              ].map(([label, Icon]) => (
                <Button
                  key={label as string}
                  variant={label === "All sessions" ? "secondary" : "ghost"}
                  className="justify-start gap-3 text-sm"
                >
                  <Icon className="size-4" />
                  {label as string}
                </Button>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Conversion
                </p>
                <Button variant="ghost" size="icon-xs">
                  <Plus className="size-4" />
                </Button>
              </div>
              {[
                ["Landing pages", Zap],
                ["Email campaigns", FileText],
                ["Social launch kit", ImageIcon],
              ].map(([label, Icon]) => (
                <Button
                  key={label as string}
                  variant="ghost"
                  className="justify-start gap-3 text-sm"
                >
                  <Icon className="size-4" />
                  {label as string}
                </Button>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Recent sessions
              </p>
              {filteredSessions.length > 0 ? (
                filteredSessions.map((session, index) => (
                  <Button
                    key={session}
                    variant={index === 0 && !query ? "secondary" : "ghost"}
                    className="h-auto justify-start gap-3 truncate py-2 text-left text-sm font-normal"
                  >
                    <Clock3 className="size-4 shrink-0 text-muted-foreground" />{" "}
                    <span className="truncate">{session}</span>
                  </Button>
                ))
              ) : (
                <p className="px-2 py-3 text-xs text-muted-foreground">No sessions found</p>
              )}
            </div>
          </div>
        </ScrollArea>
        <div className="border-t border-sidebar-border p-3">
          <Button variant="ghost" className="w-full justify-start gap-3">
            <div className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold">
              AK
            </div>
            <span className="flex-1 text-left">Alex Kim</span>
            <MoreHorizontal className="size-4 text-muted-foreground" />
          </Button>
        </div>
      </aside>

      {/* Dialog for new workspace */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create new workspace</DialogTitle>
            <DialogDescription>
              Enter the path where you want to set up the new project workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="path" className="text-sm font-medium">
                Path
              </label>
              <Input
                id="path"
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                placeholder="/path/to/your/project"
                className="w-full"
              />
            </div>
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
            <Button
              onClick={handleCreateWorkspace}
              disabled={!pathInput.trim() || workspaceLoading}
            >
              {workspaceLoading ? "Connecting..." : "Next"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
