"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled((window.scrollY || document.documentElement.scrollTop) > 10);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4 sm:px-8">
      <nav
        className={`flex w-full items-center justify-between gap-3 rounded-full border px-4 py-3 transition-[background-color,border-color,color,box-shadow,backdrop-filter,max-width,padding] duration-700 ease-out sm:gap-4 sm:px-5 sm:py-3.5 border-slate-200/70 bg-white/50 text-slate-900 shadow-[0_10px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm backdrop-saturate-200 ${
          scrolled
            ? "max-w-[600px] px-3 py-2.5 sm:px-4 sm:py-3"
            : "max-w-[826px]"
        }`}
      >
        <Link href="#top" className="font-serif text-xl tracking-tight">
          Dino
        </Link>
        <div className="hidden items-center gap-8 text-sm font-medium md:flex">
          <Link
            className="transition-opacity hover:opacity-70"
            href="#how-it-works"
          >
            How it works
          </Link>
          <Link
            className="transition-opacity hover:opacity-70"
            href="#showcase"
          >
            Showcases
          </Link>
          <Link className="transition-opacity hover:opacity-70" href="#pricing">
            Pricing
          </Link>
          <Link className="transition-opacity hover:opacity-70" href="#login">
            Login
          </Link>
        </div>
        <Button
          asChild
          className="hidden rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 md:inline-flex"
          variant="ghost"
        >
          <Link href="#start">Get started</Link>
        </Button>
        <Button
          aria-label="Toggle menu"
          className="md:hidden"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </nav>
      {open && (
        <div className="absolute left-4 right-4 top-[72px] mx-auto flex max-w-6xl flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white/90 p-5 text-slate-900 shadow-lg backdrop-blur-md sm:left-8 sm:right-8 md:hidden">
          <Link href="#how-it-works">How it works</Link>
          <Link href="#showcase">Showcases</Link>
          <Link href="#pricing">Pricing</Link>
          <Link href="#login">Login</Link>
        </div>
      )}
    </header>
  );
}
