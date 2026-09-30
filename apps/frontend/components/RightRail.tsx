import { ArrowUp, Atom, ChevronDown, Plus, Upload } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export default function RightRail() {
  return (
    <aside className="hidden w-[285px] shrink-0 border-l border-border bg-muted/20 xl:flex xl:flex-col">
      <div className="flex h-16 items-center border-b border-border px-5">
        <p className="text-sm font-medium">Session details</p>
      </div>
      <div className="flex flex-col gap-6 p-5">
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Output
          </p>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium">Landing page</span>
              <Badge variant="secondary">Draft</Badge>
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              A responsive conversion page with a clear story and focused CTA.
            </p>
            <Button variant="outline" size="sm" className="mt-4 w-full">
              <ArrowUp data-icon="inline-end" /> Open canvas
            </Button>
          </div>
        </div>
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Files
          </p>
          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-card/50 p-4 text-center">
            <Upload className="mx-auto text-muted-foreground" />
            <p className="text-sm font-medium">Add files later</p>
            <p className="text-xs leading-5 text-muted-foreground">
              Drop references, brand assets, and notes here.
            </p>
            <Button variant="ghost" size="sm">
              <Plus data-icon="inline-start" /> Add file
            </Button>
          </div>
        </div>
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Model
          </p>
          <Button variant="outline" className="w-full justify-between">
            <span className="flex items-center gap-2">
              <Atom /> make.design v1
            </span>
            <ChevronDown />
          </Button>
        </div>
      </div>
    </aside>
  );
}
