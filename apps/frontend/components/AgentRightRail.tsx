"use client";

import { Check, FileCode2, FolderOpen, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useChatStore } from "@/stores/store";

export default function AgentRightRail() {
  const workspace = useChatStore((state) => state.workspace);
  const proposedEdits = useChatStore((state) => state.proposedEdits);
  const editActionLoading = useChatStore((state) => state.editActionLoading);
  const approveEdit = useChatStore((state) => state.approveEdit);
  const discardEdit = useChatStore((state) => state.discardEdit);
  const pending = proposedEdits.filter((edit) => edit.status === "pending");

  return (
    <aside className="hidden w-[300px] shrink-0 flex-col border-l border-[#252830] bg-[#111318] text-[#e5e7eb] xl:flex">
      <div className="flex h-14 items-center border-b border-[#252830] px-5">
        <p className="text-sm font-medium">Changes</p>
        <Badge variant="outline" className="ml-auto border-[#373c46] text-[#9ba3af]">
          {pending.length} pending
        </Badge>
      </div>
      <div className="flex-1 space-y-7 overflow-y-auto p-4">
        <section>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7f8794]">
            Workspace
          </p>
          <div className="rounded-xl border border-[#2d323b] bg-[#181b21] p-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <FolderOpen size={15} className="text-emerald-300" />
              <span className="truncate">{workspace?.name ?? "No workspace selected"}</span>
            </div>
            <p className="mt-2 break-all font-mono text-[10px] leading-4 text-[#828a96]">
              {workspace?.rootPath ?? "Connect a local project folder to begin."}
            </p>
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7f8794]">
              Proposed edits
            </p>
          </div>
          {!pending.length && (
            <div className="rounded-xl border border-dashed border-[#30343d] px-3 py-5 text-center">
              <FileCode2 size={18} className="mx-auto text-[#69717d]" />
              <p className="mt-2 text-xs font-medium text-[#b0b6c0]">No changes to review</p>
              <p className="mt-1 text-[10px] leading-4 text-[#777f8b]">
                When Dino proposes a code change, you can inspect it here before applying it.
              </p>
            </div>
          )}
          <div className="space-y-3">
            {pending.map((edit) => (
              <article
                key={edit.id}
                className="overflow-hidden rounded-xl border border-[#30343d] bg-[#181b21]"
              >
                <div className="border-b border-[#2b3038] p-3">
                  <div className="flex items-start gap-2">
                    <FileCode2 size={14} className="mt-0.5 shrink-0 text-[#9aa3af]" />
                    <p className="min-w-0 break-all font-mono text-[11px] text-[#e1e4e9]">
                      {edit.path}
                    </p>
                  </div>
                  <p className="mt-2 text-[11px] leading-4 text-[#929aa6]">{edit.reason}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 p-3">
                  <Button
                    size="sm"
                    onClick={() => workspace && void approveEdit(edit.id, workspace.id)}
                    disabled={!workspace || editActionLoading[edit.id]}
                    className="h-8 gap-1.5 bg-emerald-400 text-[11px] text-[#102018] hover:bg-emerald-300"
                  >
                    <Check size={13} />
                    Apply
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void discardEdit(edit.id)}
                    disabled={editActionLoading[edit.id]}
                    className="h-8 gap-1.5 border-[#3b404a] text-[11px] text-[#c1c6ce] hover:bg-[#252932]"
                  >
                    <X size={13} />
                    Reject
                  </Button>
                </div>
                <details className="border-t border-[#2b3038] px-3 py-2">
                  <summary className="cursor-pointer text-[10px] text-[#8e96a2]">
                    Preview proposed content
                  </summary>
                  <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-[#101216] p-2 font-mono text-[10px] leading-4 text-[#b7c1bb]">
                    {edit.newContent}
                  </pre>
                </details>
              </article>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
