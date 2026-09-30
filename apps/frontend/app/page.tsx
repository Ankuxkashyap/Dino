"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Image as ImageIcon,
  LayoutTemplate,
  MessageCircle,
  Palette,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import heroImage from "../assets/heroImage.png";
import Navbar from "@/components/common/Navbar";

const ACCENT = "#2F6F5E";

function PromptBox() {
  const [prompt, setPrompt] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div
      id="start"
      className="mx-auto mt-10 max-w-xl rounded-xl border border-[#E4E2DB] bg-[#FAFAF7] p-3 text-left shadow-sm"
    >
      <Textarea
        aria-label="Describe the change you want to make"
        value={prompt}
        onChange={(event) => {
          setPrompt(event.target.value);
          setSent(false);
        }}
        placeholder="Describe the change you want to make in your project..."
        className="min-h-20 w-full resize-none border-0 bg-transparent px-3 pt-2 text-base text-[#121417] placeholder:text-[#6E7278] focus-visible:ring-0"
      />
      <div className="flex items-center justify-between px-2 pb-1">
        <Button
          variant="ghost"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#6E7278] hover:bg-[#F0EEE7] hover:text-[#121417]"
        >
          <LayoutTemplate size={16} /> Web Design <ChevronDown size={14} />
        </Button>
        <Button
          aria-label="Submit prompt"
          onClick={() => setSent(true)}
          variant="outline"
          size="icon"
          className="grid size-10 place-items-center rounded-md border-[#121417] text-[#121417] hover:bg-[#121417] hover:text-[#FAFAF7]"
        >
          <ArrowUp size={18} />
        </Button>
      </div>
      {sent && (
        <p className="px-3 pb-2 font-mono text-sm" style={{ color: ACCENT }}>
          Request received — applying to your workspace.
        </p>
      )}
    </div>
  );
}

const features = [
  {
    icon: WandSparkles,
    title: "From prompt to working code",
    text: "Describe the modification you need, and the AI applies it directly to your local codebase.",
  },
  {
    icon: MessageCircle,
    title: "Edit your project through chat",
    text: "Ask to add a feature, fix a bug, refactor a component, or update configuration.",
  },
  {
    icon: Palette,
    title: "Connect any LLM API",
    text: "Use Claude, ChatGPT, Gemini, OpenRouter, Ollama, or your own local model.",
  },
  {
    icon: ImageIcon,
    title: "Works with your local workspace",
    text: "Operates directly in your project directory, reading and writing files securely.",
  },
];

function FeatureSection() {
  return (
    <section
      id="how-it-works"
      className="bg-[#FAFAF7] px-5 py-24 text-[#121417] sm:px-8"
    >
      <div className="mx-auto max-w-3xl">
        <h2 className="max-w-lg font-mono text-3xl leading-tight sm:text-4xl">
          You don&apos;t need to switch contexts to change your project.
        </h2>
        <div className="mt-14 border-t border-[#E4E2DB]">
          {features.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="flex gap-6 border-b border-[#E4E2DB] py-8"
            >
              <Icon
                className="mt-1 shrink-0 text-[#121417]"
                size={20}
                strokeWidth={1.5}
              />
              <div>
                <h3 className="font-mono text-base">{title}</h3>
                <p className="mt-2 max-w-sm text-[15px] leading-7 text-[#6E7278]">
                  {text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Page() {
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = heroImage.src;
    img.onload = () => setImageLoaded(true);
    img.onerror = () => setImageLoaded(true);
  }, []);

  return (
    <main id="top" className="overflow-hidden bg-[#FAFAF7]">
      <section
        className="relative min-h-[900px] bg-cover bg-center px-5 pb-20 pt-36 text-[#121417] sm:px-8"
        style={{
          backgroundImage: imageLoaded ? `url(${heroImage.src})` : "none",
          backgroundColor: "#FAFAF7",
        }}
      >
        <Navbar />
        <div className="relative z-10 mx-auto max-w-4xl text-center mt-30">
          <div className="mx-auto max-w-2xl rounded-2xl bg-transparent px-8 py-10 sm:px-12">
            <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-[#E4E2DB] bg-white px-4 py-2 font-mono text-sm text-[#6E7278]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: ACCENT }}
              />
              local ai development harness
            </div>
            <h1 className="font-mono text-6xl tracking-tight sm:text-8xl">
              Dion
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-black/80 sm:text-xl">
              Connect your local project to your favorite LLM.
              <br className="hidden sm:block" /> Describe the change, and watch
              it happen in your workspace.
            </p>
          </div>
          <PromptBox />
        </div>
      </section>

      <section
        id="showcase"
        className="bg-[#FAFAF7] px-5 py-10 text-center text-[#121417] sm:px-8"
      >
        <h2 className="mx-auto mt-4 max-w-3xl font-mono text-4xl leading-tight sm:text-5xl">
          Your local AI copilot.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-[#6E7278]">
          Connect your workspace, choose your LLM provider, and let the AI make
          changes based on your prompts — all without leaving your IDE.
        </p>
      </section>

      <FeatureSection />

      <section
        id="pricing"
        className="bg-[#121417] px-5 py-24 text-center text-white sm:px-8"
      >
        <h2 className="font-mono text-4xl sm:text-5xl">
          Start with your local setup.
        </h2>
        <p className="mx-auto mt-5 max-w-md leading-7 text-white/60">
          No cloud dependencies. No complex configuration. Just connect your
          project and start prompting.
        </p>
        <Button
          asChild
          variant="ghost"
          className="mt-8 inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 font-medium text-[#121417] hover:bg-white/90"
        >
          <Link href="#start">
            Get started <ArrowUpRight size={16} />
          </Link>
        </Button>
        <footer className="mx-auto mt-24 flex max-w-6xl flex-col justify-between gap-4 border-t border-white/15 pt-6 text-sm text-white/40 sm:flex-row">
          <span className="font-mono text-white/80">dion</span>
          <span>© 2026 Dion. Built for local AI development.</span>
        </footer>
      </section>
    </main>
  );
}
