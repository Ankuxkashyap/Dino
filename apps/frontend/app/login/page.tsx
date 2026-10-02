import Link from "next/link";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="grid min-h-dvh place-items-center bg-[#111318] px-4 text-[#e5e7eb]">
      <section className="w-full max-w-sm rounded-2xl border border-[#30343d] bg-[#181b21] p-8 text-center shadow-2xl shadow-black/20">
        <div className="mx-auto grid size-11 place-items-center rounded-xl bg-emerald-400 text-[#102018]">
          <Bot size={22} />
        </div>
        <h1 className="mt-5 text-xl font-semibold">Sign in to Dino</h1>
        <p className="mt-2 text-sm leading-6 text-[#969eaa]">
          Use your Google account to access your workspaces and chats.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-rose-300">
            Google sign-in didn’t complete. Please try again.
          </p>
        )}
        <Button asChild className="mt-6 w-full bg-emerald-400 text-[#102018] hover:bg-emerald-300">
          <a href={`${API_BASE}/auth/google`}>Continue with Google</a>
        </Button>
        <Link href="/" className="mt-5 inline-block text-xs text-[#858d99] hover:text-white">
          Back to home
        </Link>
      </section>
    </main>
  );
}
