"use client";

import { useState } from "react";
import { Check, FileCode2, FolderOpen, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChatStore } from "@/stores/store";

export default function AgentRightRail({ mobile = false }: { mobile?: boolean }) {
  const [editToReject, setEditToReject] = useState<string | null>(null);
  const workspace = useChatStore((state) => state.workspace);
  const proposedEdits = useChatStore((state) => state.proposedEdits);
  const editActionLoading = useChatStore((state) => state.editActionLoading);
  const approveEdit = useChatStore((state) => state.approveEdit);
  const discardEdit = useChatStore((state) => state.discardEdit);
  const pending = proposedEdits.filter((edit) => edit.status === "pending");
  const pendingReject = pending.find((edit) => edit.id === editToReject);

  const confirmReject = async () => {
    if (!editToReject) return;
    await discardEdit(editToReject);
    setEditToReject(null);
  };

  return (
    <>
      <aside
        className={
          mobile
            ? "flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-background text-foreground"
            : "hidden w-72 shrink-0 flex-col border-l bg-background text-foreground xl:flex"
        }
      >
        <div className="flex min-h-16 items-center border-b px-4 sm:px-5">
          <h2 className="text-sm font-medium">Changes</h2>
          <Badge variant="outline" className="ml-auto text-xs text-muted-foreground">
            {pending.length} pending
          </Badge>
        </div>
        <div className="flex-1 space-y-8 overflow-y-auto p-4">
          <section>
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">Workspace</h3>
            <div className="rounded-lg border bg-card p-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <FolderOpen size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{workspace?.name ?? "No workspace selected"}</span>
              </div>
              <p className="mt-2 break-all text-xs leading-5 text-muted-foreground">
                {workspace?.rootPath ?? "Connect a local project folder to begin."}
              </p>
            </div>
          </section>
          <section>
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">Proposed edits</h3>
            {!pending.length && (
              <div className="border-t py-5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <FileCode2 size={16} className="text-muted-foreground" aria-hidden="true" />
                  No changes to review
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Proposed code changes will appear here for review before they are applied.
                </p>
              </div>
            )}
            <div className="space-y-4">
              {pending.map((edit) => (
                <article key={edit.id} className="overflow-hidden rounded-lg border bg-card">
                  <div className="p-3">
                    <div className="flex items-start gap-2">
                      <FileCode2 size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <p className="min-w-0 break-all text-sm font-medium">{edit.path}</p>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{edit.reason}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t p-3">
                    <Button
                      onClick={() => workspace && void approveEdit(edit.id, workspace.id)}
                      disabled={!workspace || editActionLoading[edit.id]}
                      className="min-h-11 gap-2"
                    >
                      <Check size={16} aria-hidden="true" />
                      Apply
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setEditToReject(edit.id)}
                      disabled={editActionLoading[edit.id]}
                      className="min-h-11 gap-2"
                    >
                      <X size={16} aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                  <details className="border-t px-3 py-2">
                    <summary className="cursor-pointer py-1 text-sm text-muted-foreground hover:text-foreground">
                      Preview proposed content
                    </summary>
                    <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs leading-5 text-foreground">
                      {edit.newContent}
                    </pre>
                  </details>
                </article>
              ))}
            </div>
          </section>
        </div>
      </aside>
      <Dialog open={Boolean(editToReject)} onOpenChange={(open) => !open && setEditToReject(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject this proposed edit?</DialogTitle>
            <DialogDescription>
              {pendingReject?.path
                ? `The proposed change to ${pendingReject.path} will be discarded.`
                : "This proposed change will be discarded."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditToReject(null)}>
              Keep edit
            </Button>
            <Button variant="destructive" onClick={() => void confirmReject()}>
              Reject edit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
