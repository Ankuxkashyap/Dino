"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, Check, FileCode2, GitPullRequest, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Navbar from "@/components/common/Navbar";

const features = [
  {
    icon: FileCode2,
    title: "Understand a codebase",
    text: "Ask questions about your project and inspect relevant files in one place.",
  },
  {
    icon: GitPullRequest,
    title: "Review every change",
    text: "Proposed edits stay visible as a diff until you choose what to apply.",
  },
  {
    icon: ShieldCheck,
    title: "Keep control",
    text: "Your workspace stays yours. Changes are staged for your review first.",
  },
];

function PromptBox() {
  const [prompt, setPrompt] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div id="start" className="rounded-lg border bg-card p-4 text-card-foreground">
      <label htmlFor="sample-prompt" className="text-sm font-medium">
        Try a sample request
      </label>
      <p className="mt-1 text-sm text-muted-foreground">
        Describe a change to preview a request.
      </p>
      <Textarea
        id="sample-prompt"
        aria-label="Describe a change you want to make"
        value={prompt}
        onChange={(event) => {
          setPrompt(event.target.value);
          setSent(false);
        }}
        placeholder="Explain how authentication works"
        className="mt-4 min-h-24 resize-y border-0 bg-muted/60 px-3 py-3 shadow-none placeholder:text-muted-foreground focus-visible:ring-0"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Connect a project to send requests.</p>
        <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label="Submit sample request" onClick={() => setSent(true)}>
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>
      {sent && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-primary">
          <Check size={16} aria-hidden="true" /> Sample request noted.
        </p>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <main id="top" className="min-h-screen bg-background text-foreground">
      <Navbar />
      <section className="mx-auto grid w-full min-w-0 grid-cols-1 max-w-6xl items-center gap-8 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div className="min-w-0 max-w-xl">
          <p className="mb-4 text-sm font-medium text-muted-foreground">A focused workspace for your code</p>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Understand your code. Improve it with care.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
            Ask about your code, explore a bug, or plan an improvement. Review every proposed edit
            before it reaches your files.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="min-h-11">
              <Link href="/login">
                Open your workspace <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="min-h-11">
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">Every file change waits for your approval.</p>
        </div>
        <div className="min-w-0 w-full max-w-xl lg:justify-self-end">
          <PromptBox />
          <p className="mt-3 px-1 text-xs text-muted-foreground">
            Connect a project to send your request.
          </p>
        </div>
      </section>
      <section id="how-it-works" className="border-t bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-muted-foreground">How Dino works</p>
            <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              A clear path from question to reviewed change.
            </h2>
          </div>
          <div className="mt-10 grid gap-0 border-y md:grid-cols-3 md:divide-x">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="flex gap-4 border-b py-6 md:border-b-0 md:px-6 md:first:pl-0 md:last:pr-0">
                <Icon className="mt-0.5 shrink-0 text-muted-foreground" size={20} strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <h3 className="text-base font-medium">{title}</h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{text}</p>
                </div>
              </article>
            ))}
          </div>
          <footer className="mt-8 flex flex-col justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
            <span className="font-medium text-foreground">Dino</span>
            <span>AI workspace assistant</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
