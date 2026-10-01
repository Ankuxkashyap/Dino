"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Code2, Menu, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import AgentSidebar from "@/components/common/AgentSidebar";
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
  const messages = useChatStore((state) => state.messages);
  const workspace = useChatStore((state) => state.workspace);
  const progress = useChatStore((state) => state.progress);
  const isSending = useChatStore((state) => state.isSending);
  const sessionId = useChatStore((state) => state.sessionId);
  const setSessionId = useChatStore((state) => state.setSessionId);
  const pushUserMessage = useChatStore((state) => state.pushUserMessage);
  const handleProgress = useChatStore((state) => state.handleProgress);
  const handleFinal = useChatStore((state) => state.handleFinal);
  const handleSocketError = useChatStore((state) => state.handleSocketError);
  const chatError = useChatStore((state) => state.chatError);

  useEffect(() => {
    if (!socket.connected) socket.connect();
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
    };
  }, [handleFinal, handleProgress, handleSocketError, sessionId, setSessionId, socket]);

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
            <p className="truncate text-sm font-medium">{workspace?.name ?? "Workspace"}</p>
            <p className="truncate text-xs text-[#858d99]">
              {workspace?.rootPath ?? "Connect a project to start"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#929aa6]">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Local workspace
        </div>
      </header>
      <ScrollArea className="flex-1 bg-[#17191f]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-8 sm:px-8 sm:py-12">
          {!messages.length && (
            <div className="mx-auto mb-2 mt-[8vh] w-full max-w-xl text-center">
              <div className="mx-auto mb-5 grid size-12 place-items-center rounded-2xl border border-[#30343d] bg-[#20242c] text-emerald-300">
                <Code2 size={21} />
              </div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#858d99]">
                {workspace?.name ?? "Dion coding agent"}
              </p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#f0f1f3] sm:text-3xl">
                What should we build?
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#969eaa]">
                Ask about your code, investigate a bug, or request a change. Dion will review the
                project and stage edits for you.
              </p>
              <div className="mt-7 grid gap-2 text-left sm:grid-cols-3">
                {starters.map((item) => (
                  <button
                    key={item}
                    onClick={() => setPrompt(item)}
                    className="rounded-xl border border-[#30343d] bg-[#1c1f26] p-3 text-xs leading-5 text-[#c4c9d1] transition hover:border-[#555d68] hover:bg-[#22262e]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message, index) => (
            <div
              key={message.id ?? index}
              className={message.role === "user" ? "flex justify-end" : "flex gap-3"}
            >
              {message.role === "assistant" && (
                <div className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#343943] bg-[#22262e] text-emerald-300">
                  <Sparkles size={14} />
                </div>
              )}
              <div
                className={
                  message.role === "user"
                    ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-[#30343d] bg-[#252932] px-4 py-3 text-sm leading-6 text-[#e5e7eb]"
                    : "max-w-[85%] whitespace-pre-wrap pt-0.5 text-sm leading-7 text-[#d9dce2]"
                }
              >
                {message.content}
              </div>
            </div>
          ))}
          {isSending && (
            <div className="flex gap-3">
              <div className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#343943] bg-[#22262e] text-emerald-300">
                <Sparkles size={14} />
              </div>
              <div className="pt-1 font-mono text-xs leading-7 text-[#9199a5]">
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
        </div>
      </ScrollArea>
      <div className="mx-auto w-full max-w-3xl bg-[#17191f] px-4 pb-5 sm:px-8 sm:pb-8">
        <div className="rounded-2xl border border-[#343943] bg-[#20232a] p-2 shadow-lg shadow-black/10 focus-within:border-[#5c6572]">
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
            placeholder={
              workspaceId
                ? "Ask about your code or describe a change…"
                : "Connect a workspace to start chatting"
            }
            className="min-h-20 resize-none border-0 bg-transparent px-3 py-2 text-sm text-[#e5e7eb] shadow-none placeholder:text-[#7d8591] focus-visible:ring-0"
          />
          <div className="flex items-center justify-between px-2 pb-1">
            <p className="px-2 text-[10px] text-[#747c88]">
              Enter to send · Shift + Enter for a new line
            </p>
            <Button
              size="icon"
              onClick={submit}
              disabled={isSending || !workspaceId || !prompt.trim()}
              aria-label="Send message"
              className="rounded-lg bg-emerald-400 text-[#102018] hover:bg-emerald-300"
            >
              <ArrowUp size={18} />
            </Button>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-[#6f7782]">
          Review proposed changes before applying them to your files.
        </p>
      </div>
    </section>
  );
}
