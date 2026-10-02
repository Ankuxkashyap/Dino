import {
  ArrowUp,
  Bot,
  ImageIcon,
  Menu,
  MoreHorizontal,
  PanelLeft,
  Paperclip,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { useEffect, useState } from "react";
import { Badge } from "./ui/badge";
import Sidebar from "./common/Sidebar";
import { useSocket } from "@/hooks/socket";
import { useChatStore } from "@/stores/store"; // adjust path
import type { ChatProgressEvent } from "@/stores/store";
import type { SendMessageResponse } from "@ai-agent/shared-types";

const ACCENT = "#2F6F5E";

export default function Chat({ workspaceId }: { workspaceId: string }) {
  const socket = useSocket();
  const [prompt, setPrompt] = useState("");

  const messages = useChatStore((s) => s.messages);
  const progress = useChatStore((s) => s.progress);
  const isSending = useChatStore((s) => s.isSending);
  const sessionId = useChatStore((s) => s.sessionId);
  const setSessionId = useChatStore((s) => s.setSessionId);
  const handleProgress = useChatStore((s) => s.handleProgress);
  const handleFinal = useChatStore((s) => s.handleFinal);
  const handleSocketError = useChatStore((s) => s.handleSocketError);

  useEffect(() => {
    if (!socket.connected) socket.connect(); // safe no-op if already connected

    const activeSessionId = sessionId ?? crypto.randomUUID();
    if (!sessionId) setSessionId(activeSessionId);
    socket.emit("join", { sessionId: activeSessionId });

    const onProgress = (event: ChatProgressEvent) => handleProgress(event);
    const onFinal = (result: SendMessageResponse) => handleFinal(result);
    const onError = (event: { message: string }) => handleSocketError(event.message);

    socket.on("progress", onProgress);
    socket.on("final", onFinal);
    socket.on("error", onError);

    return () => {
      socket.off("progress", onProgress);
      socket.off("final", onFinal);
      socket.off("error", onError);
      // no socket.disconnect() here — connection persists across navigation
    };
  }, [handleFinal, handleProgress, handleSocketError, sessionId, setSessionId, socket]);

  const submit = () => {
    if (!prompt.trim() || !sessionId || !workspaceId) return;
    socket.emit("message", { workspaceId, sessionId, message: prompt });
    setPrompt("");
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-background">
      <header className="flex h-16 items-center justify-between border-b border-border px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] p-0">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <Sidebar mobile />
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">SaaS landing page</p>
            <p className="text-xs text-muted-foreground">Updated just now</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Toggle panel">
            <PanelLeft />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Rename session</DropdownMenuItem>
              <DropdownMenuItem>Duplicate session</DropdownMenuItem>
              <DropdownMenuItem>Archive session</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <ScrollArea className="flex-1">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-8 sm:py-12">
          {messages.map((message, index) => (
            <div
              key={message.id ?? index}
              className={message.role === "user" ? "flex justify-end" : "flex gap-3"}
            >
              {message.role === "assistant" && (
                <div
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
                  style={{ backgroundColor: "#121417" }}
                >
                  <Sparkles size={16} />
                </div>
              )}
              <div
                className={
                  message.role === "user"
                    ? "max-w-[85%] rounded-2xl rounded-br-md bg-muted px-4 py-3 text-sm leading-6"
                    : "max-w-[85%] text-sm leading-7 text-foreground"
                }
              >
                {message.content}
              </div>
            </div>
          ))}

          {isSending && progress && (
            <div className="flex gap-3">
              <div
                className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
                style={{ backgroundColor: "#121417" }}
              >
                <Sparkles size={16} />
              </div>
              <div className="max-w-[85%] font-mono text-sm leading-7 text-muted-foreground">
                {progress.status === "thinking" && "Thinking..."}
                {progress.status === "tool_call" && `Calling ${progress.detail}...`}
                {progress.status === "final_answer" && "Wrapping up..."}
              </div>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Zap size={14} style={{ color: ACCENT }} /> Suggested next steps
            </div>
            <div className="flex flex-wrap gap-2">
              {["Make it more minimal", "Add social proof", "Explore a darker direction"].map(
                (item) => (
                  <Button
                    key={item}
                    variant="outline"
                    size="sm"
                    className="rounded-md"
                    onClick={() => setPrompt(item)}
                  >
                    {item}
                  </Button>
                ),
              )}
            </div>
          </div>
        </div>
      </ScrollArea>
      <div className="mx-auto w-full max-w-3xl px-4 pb-5 sm:px-8 sm:pb-8">
        <div className="rounded-xl border border-border bg-card p-2 focus-within:border-foreground/30">
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229
              ) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="Ask Dino to create or refine..."
            className="min-h-20 resize-none border-0 bg-transparent px-3 py-2 shadow-none focus-visible:ring-0"
          />
          <div className="flex items-center justify-between px-2 pb-1">
            <div className="flex gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Attach file">
                <Paperclip />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Add image">
                <ImageIcon />
              </Button>
              <Badge variant="outline" className="ml-1 hidden gap-1 font-mono sm:flex">
                <Bot size={12} /> Creative mode
              </Badge>
            </div>
            <Button
              size="icon"
              onClick={submit}
              disabled={isSending || !workspaceId}
              aria-label="Send message"
              className="rounded-md"
            >
              <ArrowUp />
            </Button>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Dino can make mistakes. Review important details.
        </p>
      </div>
    </section>
  );
}
