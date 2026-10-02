"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AgentSidebar from "@/components/common/AgentSidebar";
import AgentChat from "@/components/AgentChat";
import AgentRightRail from "@/components/AgentRightRail";
import { useChatStore } from "@/stores/store";
import { getCurrentUser } from "@/lib/apis/api";

export default function Page() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const workspace = useChatStore((s) => s.workspace);
  useEffect(() => {
    let active = true;
    void getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (!user) router.replace("/login");
        else setAuthLoading(false);
      })
      .catch(() => router.replace("/login"));
    return () => {
      active = false;
    };
  }, [router]);

  if (authLoading) {
    return (
      <main className="grid h-dvh place-items-center bg-[#111318] text-sm text-[#929aa6]">
        Checking your session…
      </main>
    );
  }
  return (
    <main className="flex h-dvh overflow-hidden bg-background text-foreground">
      <AgentSidebar />
      <AgentChat workspaceId={workspace?.id ?? ""} />
      <AgentRightRail />
    </main>
  );
}
