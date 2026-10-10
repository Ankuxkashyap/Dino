import Link from "next/link";
import { ArrowLeft, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <nav aria-label="Main navigation" className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3 rounded-md text-base font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-md bg-foreground text-background">
              <Bot size={18} aria-hidden="true" />
            </span>
            Dino
          </Link>
          <Button asChild variant="ghost" size="sm" className="min-h-11 !text-foreground visited:!text-foreground">
            <Link href="/">
              <ArrowLeft aria-hidden="true" /> Back to home
            </Link>
          </Button>
        </nav>
      </header>
      <section className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm rounded-lg border bg-card p-6 text-card-foreground sm:p-8">
          <div className="grid size-10 place-items-center rounded-md bg-muted text-foreground">
            <Bot size={20} aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-2xl font-semibold leading-tight tracking-tight">Sign in to Dino</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Use your Google account to access your workspaces and chats.
          </p>
          {error && (
            <p role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Google sign-in didn’t complete. Please try again.
            </p>
          )}
          <Button asChild size="lg" className="mt-6 min-h-11 w-full">
            <a href={`${API_BASE}/auth/google`}>Continue with Google</a>
          </Button>
        </div>
      </section>
    </main>
  );
}
