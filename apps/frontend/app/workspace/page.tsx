"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AgentSidebar from "@/components/common/AgentSidebar";
import AgentChat from "@/components/AgentChat";
import AgentRightRail from "@/components/AgentRightRail";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatStore } from "@/stores/store";
import { getCurrentUser } from "@/lib/apis/api";

function WorkspaceLoading() {
  return (
    <main className="flex h-dvh overflow-hidden bg-background text-foreground">
      <aside aria-hidden="true" className="hidden w-64 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-full" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-4/5" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-3/4" />
        </div>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <header aria-hidden="true" className="flex h-16 items-center border-b px-4 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48 max-w-[60vw]" />
          </div>
        </header>
        <div aria-hidden="true" className="flex flex-1 flex-col items-center justify-center gap-4 px-4">
          <Skeleton className="size-12 rounded-md" />
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div aria-hidden="true" className="border-t p-4 sm:px-6">
          <Skeleton className="mx-auto h-24 w-full max-w-3xl rounded-lg" />
        </div>
      </section>
      <aside aria-hidden="true" className="hidden w-72 shrink-0 flex-col gap-6 border-l p-4 xl:flex">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </aside>
      <p role="status" className="sr-only">Loading your workspace</p>
    </main>
  );
}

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

  if (authLoading) return <WorkspaceLoading />;

  return (
    <main className="flex h-dvh overflow-hidden bg-background text-foreground">
      <AgentSidebar />
      <AgentChat workspaceId={workspace?.id ?? ""} />
      <AgentRightRail />
    </main>
  );
}