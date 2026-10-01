"use client";

import AgentSidebar from "@/components/common/AgentSidebar";
import AgentChat from "@/components/AgentChat";
import AgentRightRail from "@/components/AgentRightRail";
import { useChatStore } from "@/stores/store";

export default function Page() {
  const workspace = useChatStore((s) => s.workspace);
  return (
    <main className="flex h-dvh overflow-hidden bg-background text-foreground">
      <AgentSidebar />
      <AgentChat workspaceId={workspace?.id ?? ""} />
      <AgentRightRail />
    </main>
  );
}
