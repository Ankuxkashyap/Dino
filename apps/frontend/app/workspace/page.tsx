"use client";

import Sidebar from "@/components/common/Sidebar";
import Chat from "@/components/Chat";
import RightRail from "@/components/RightRail";
import { useChatStore } from "@/stores/store";

export default function Page() {
  const workspace = useChatStore((s) => s.workspace);
  console.log("workspace in page.tsx", workspace);
  return (
    <main className="flex h-dvh overflow-hidden bg-background text-foreground">
      <Sidebar />
      <Chat
        workspaceId={workspace?.id || "9301a2d3-06e7-4a56-a30c-dba3293f4d6b"}
      />
      <RightRail />
    </main>
  );
}
