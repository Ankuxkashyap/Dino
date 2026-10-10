"use client";

import Link from "next/link";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  return (
    <header className="border-b bg-background">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
        <Link href="#top" className="flex items-center gap-3 rounded-md text-base font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-md bg-foreground text-background">
            <Bot size={18} aria-hidden="true" />
          </span>
          Dino
        </Link>
        <div className="flex items-center gap-2 sm:gap-5">
          <Link className="hidden rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground visited:!text-muted-foreground sm:inline-flex" href="#how-it-works">
            How it works
          </Link>
          <Button asChild variant="outline" size="sm" className="min-h-11 px-4 !text-foreground">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </nav>
    </header>
  );
}
