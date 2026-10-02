"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Code2, LoaderCircle, Menu, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import AgentSidebar from "@/components/common/AgentSidebar";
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
    <section className="flex min-w-0 flex-1 flex-col bg-[#17191f]">
      <header className="flex h-14 items-center justify-between border-b border-[#252830] bg-[#111318] px-4 text-[#e5e7eb] sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-[#aeb5bf] hover:bg-[#20242c] lg:hidden"
              >
                <Menu size={18} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[286px] border-[#252830] bg-[#111318] p-0">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <AgentSidebar mobile />
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {activeChatTitle ?? workspace?.name ?? "Workspace"}
            </p>
            <p className="truncate text-xs text-[#858d99]">
              {workspace?.name
                ? `${workspace.name} · ${workspace.rootPath}`
                : "Connect a project to start"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#929aa6]">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Local workspace
        </div>
      </header>
      <ScrollArea className="min-h-0 flex-1 bg-[#17191f]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-8 sm:py-10">
          {!messages.length && (
            <div className="mx-auto mb-2 mt-[8vh] w-full max-w-xl text-center">
              <div className="mx-auto mb-5 grid size-12 place-items-center rounded-2xl border border-[#30343d] bg-[#20242c] text-emerald-300">
                <Code2 size={21} />
              </div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#858d99]">
                {workspace?.name ?? "Dino coding agent"}
              </p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#f0f1f3] sm:text-3xl">
                What should we build?
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#969eaa]">
                Ask about your code, investigate a bug, or request a change. Dino will review the
                project and stage edits for you.
              </p>
              <div className="mt-7 grid gap-2 text-left sm:grid-cols-3">
                {starters.map((item) => (
                  <button
                    key={item}
                    onClick={() => setPrompt(item)}
                    className="rounded-xl border border-[#30343d] bg-[#1c1f26] p-3 text-xs leading-5 text-[#c4c9d1] transition hover:border-emerald-400/50 hover:bg-[#22262e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    {item}
                  </button>
                ))}
              </div>
              {workspace && !sessionId && (
                <Button
                  onClick={() => void startNewChat()}
                  className="mt-5 gap-2 bg-emerald-400 text-[#102018] hover:bg-emerald-300"
                >
                  Start a chat
                  <ArrowUp size={15} />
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
                <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-[#343943] bg-[#22262e] text-emerald-300">
                  <Sparkles size={14} />
                </div>
              )}
              <div
                className={
                  message.role === "user" ? "max-w-[88%] sm:max-w-[80%]" : "min-w-0 flex-1"
                }
              >
                <div
                  className={`mb-1.5 flex items-center gap-2 text-[10px] font-medium ${message.role === "user" ? "justify-end text-[#858d99]" : "text-emerald-200/80"}`}
                >
                  <span>{message.role === "user" ? "You" : "Dino"}</span>
                  <time dateTime={message.createdAt} className="font-normal text-[#727a86]">
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                <div
                  className={
                    message.role === "user"
                      ? "break-words whitespace-pre-wrap rounded-2xl rounded-br-md border border-[#343943] bg-[#252932] px-4 py-3 text-sm leading-6 text-[#e5e7eb]"
                      : "break-words whitespace-pre-wrap text-sm leading-7 text-[#d9dce2]"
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
            <div className="flex gap-3">
              <div className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#343943] bg-[#22262e] text-emerald-300">
                <Sparkles size={14} />
              </div>
              <div className="pt-1 text-xs leading-7 text-[#9199a5]" aria-live="polite">
                {!progress && "Starting…"}
                {progress?.status === "thinking" && "Thinking…"}
                {progress?.status === "tool_call" && `Using ${progress.detail}…`}
                {progress?.status === "final_answer" && "Finishing response…"}
              </div>
            </div>
          )}
          {chatError && (
            <div
              role="alert"
              className="ml-10 rounded-lg border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300"
            >
              {chatError}
            </div>
          )}
          <div ref={bottomRef} aria-hidden="true" />
        </div>
      </ScrollArea>
      <div className="w-full shrink-0 border-t border-[#292d35] bg-[#17191f]/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 sm:pt-4">
        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-[#3a404a] bg-[#20232a] p-2 shadow-xl shadow-black/20 transition focus-within:border-emerald-400/50">
          <Textarea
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
                  ? "Ask about your code or describe a change…"
                  : "Create a chat session to start messaging"
                : "Connect a workspace to start chatting"
            }
            className="min-h-16 max-h-56 resize-y border-0 bg-transparent px-3 py-2 text-sm leading-6 text-[#e5e7eb] shadow-none placeholder:text-[#7d8591] focus-visible:ring-0 disabled:resize-none"
          />
          <div className="flex items-center justify-between px-2 pb-1">
            <p className="px-2 text-[10px] text-[#747c88]">
              Enter to send · Shift + Enter for a new line
            </p>
            <Button
              size="icon"
              onClick={submit}
              disabled={isSending || !workspaceId || !sessionId || !prompt.trim()}
              aria-label="Send message"
              className="rounded-lg bg-emerald-400 text-[#102018] hover:bg-emerald-300"
            >
              {isSending ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <ArrowUp size={18} />
              )}
            </Button>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-3xl px-1 text-[10px] text-[#6f7782]">
          Dino can make mistakes. Review proposed changes before applying them.
        </p>
      </div>
    </section>
  );
}
