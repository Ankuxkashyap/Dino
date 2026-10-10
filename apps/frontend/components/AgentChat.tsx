"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Code2, LoaderCircle, Menu, PanelRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import AgentSidebar from "@/components/common/AgentSidebar";
import AgentRightRail from "@/components/AgentRightRail";
import MarkdownMessage from "@/components/MarkdownMessage";
import { useSocket } from "@/hooks/socket";
import { useChatStore } from "@/stores/store";
import type { ChatProgressEvent } from "@/stores/store";
import type { SendMessageResponse } from "@ai-agent/shared-types";

const starters = [
  "Explain how this project works",
  "Find and fix a bug",
  "Add a feature to this project",
];

export default function AgentChat({ workspaceId }: { workspaceId: string }) {
  const socket = useSocket();
  const [prompt, setPrompt] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const messages = useChatStore((state) => state.messages);
  const workspace = useChatStore((state) => state.workspace);
  const progress = useChatStore((state) => state.progress);
  const isSending = useChatStore((state) => state.isSending);
  const sessionId = useChatStore((state) => state.sessionId);
  const activeChatTitle = useChatStore(
    (state) => state.chats.find((chat) => chat.sessionId === state.sessionId)?.title,
  );
  const startNewChat = useChatStore((state) => state.startNewChat);
  const pushUserMessage = useChatStore((state) => state.pushUserMessage);
  const handleProgress = useChatStore((state) => state.handleProgress);
  const handleFinal = useChatStore((state) => state.handleFinal);
  const handleSocketError = useChatStore((state) => state.handleSocketError);
  const chatError = useChatStore((state) => state.chatError);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, progress, isSending, chatError]);

  useEffect(() => {
    if (!socket.connected) socket.connect();
    if (!sessionId) return;
    socket.emit("join", { sessionId });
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
    };
  }, [handleFinal, handleProgress, handleSocketError, sessionId, socket]);

  const submit = () => {
    const message = prompt.trim();
    if (!message || !sessionId || !workspaceId || isSending) return;
    pushUserMessage(message);
    socket.emit("message", { workspaceId, sessionId, message });
    setPrompt("");
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-background">
      <header className="flex min-h-16 items-center justify-between gap-3 border-b bg-card px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0 lg:hidden" aria-label="Open workspace navigation">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-r bg-sidebar p-0">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <AgentSidebar mobile />
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {activeChatTitle ?? workspace?.name ?? "Workspace"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {workspace?.name
                ? `${workspace.name} · ${workspace.rootPath}`
                : "Connect a project to start"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden text-sm text-muted-foreground sm:inline">Local workspace</span>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="min-h-11 min-w-11 xl:hidden" aria-label="Review proposed changes">
                <PanelRight aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 border-l bg-background p-0 sm:w-80">
              <SheetTitle className="sr-only">Proposed changes</SheetTitle>
              <AgentRightRail mobile />
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-8 px-4 py-8 sm:px-8 sm:py-12">
          {!messages.length && (
            <div className="mx-auto mt-16 w-full max-w-xl text-center">
              <div className="mx-auto mb-4 grid size-12 place-items-center rounded-md border bg-muted text-muted-foreground">
                <Code2 size={20} aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-muted-foreground">
                {workspace?.name ?? "Dino coding agent"}
              </p>
              <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                What should we build?
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                Ask about your code, investigate a bug, or request a change. Dino stages proposed
                edits for you to review.
              </p>
              <div className="mt-6 grid gap-2 text-left sm:grid-cols-3">
                {starters.map((item) => (
                  <Button
                    key={item}
                    type="button"
                    variant="outline"
                    onClick={() => setPrompt(item)}
                    className="min-h-11 h-auto justify-start whitespace-normal px-3 py-3 text-left text-sm font-normal leading-5"
                  >
                    {item}
                  </Button>
                ))}
              </div>
              {workspace && !sessionId && (
                <Button onClick={() => void startNewChat()} className="mt-5 min-h-11 gap-2">
                  Start a chat
                  <ArrowUp size={16} aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
          {messages.map((message, index) => (
            <article
              key={message.id ?? index}
              className={message.role === "user" ? "flex justify-end" : "flex gap-3 sm:gap-4"}
            >
              {message.role === "assistant" && (
                <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground">
                  <Sparkles size={16} aria-hidden="true" />
                </div>
              )}
              <div
                className={
                  message.role === "user" ? "max-w-[88%] sm:max-w-[80%]" : "min-w-0 flex-1"
                }
              >
                <div
                  className={`mb-2 flex items-center gap-2 text-xs font-medium ${message.role === "user" ? "justify-end text-muted-foreground" : "text-foreground"}`}
                >
                  <span>{message.role === "user" ? "You" : "Dino"}</span>
                  <time dateTime={message.createdAt} className="font-normal text-muted-foreground">
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                <div
                  className={
                    message.role === "user"
                      ? "break-words whitespace-pre-wrap rounded-lg border bg-muted px-4 py-3 text-sm leading-6"
                      : "min-w-0 break-words whitespace-pre-wrap text-sm leading-7 text-foreground"
                  }
                >
                  {message.role === "assistant" ? (
                    <MarkdownMessage content={message.content} />
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            </article>
          ))}
          {isSending && (
            <div className="flex gap-3" aria-live="polite">
              <div className="grid size-8 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground">
                <Sparkles size={16} aria-hidden="true" />
              </div>
              <p className="pt-1 text-sm text-muted-foreground">
                {!progress && "Starting…"}
                {progress?.status === "thinking" && "Thinking…"}
                {progress?.status === "tool_call" && `Using ${progress.detail}…`}
                {progress?.status === "final_answer" && "Finishing response…"}
              </p>
            </div>
          )}
          {chatError && (
            <p role="alert" className="ml-11 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {chatError}
            </p>
          )}
          <div ref={bottomRef} aria-hidden="true" />
        </div>
      </ScrollArea>
      <div className="w-full shrink-0 border-t bg-background px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto w-full max-w-3xl rounded-lg border bg-card p-2 transition-colors focus-within:border-ring">
          <label htmlFor="chat-message" className="block px-3 pt-2 text-sm font-medium text-muted-foreground">
            Message Dino
          </label>
          <Textarea
            id="chat-message"
            value={prompt}
            aria-label="Message Dino"
            disabled={!workspaceId || !sessionId}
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
            placeholder={
              workspaceId
                ? sessionId
                  ? "Ask about your code or describe a change"
                  : "Create a chat session to start messaging"
                : "Connect a workspace to start chatting"
            }
            className="min-h-16 max-h-56 resize-y border-0 bg-transparent px-3 py-2 text-sm leading-6 shadow-none focus-visible:ring-0 disabled:resize-none"
          />
          <div className="flex items-center justify-between gap-3 px-2 pb-1">
            <p className="text-xs text-muted-foreground">Enter to send · Shift + Enter for a new line</p>
            <Button
              size="icon"
              onClick={submit}
              disabled={isSending || !workspaceId || !sessionId || !prompt.trim()}
              aria-label="Send message"
              className="min-h-11 min-w-11"
            >
              {isSending ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowUp size={18} />}
            </Button>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-3xl px-1 text-xs text-muted-foreground">
          Review proposed changes before applying them.
        </p>
      </div>
    </section>
  );
}
