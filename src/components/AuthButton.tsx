"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      setLoading(false);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="hidden h-[44px] w-[140px] animate-pulse rounded-[15px] bg-[var(--ink-100)] md:block" />
    );
  }

  if (!user) {
    return (
      <div className="hidden items-center gap-2 md:flex">
        <a
          href="/sign-in"
          className="rounded-[12px] px-4 py-2.5 text-[15px] font-medium text-[var(--ink-800)] transition-all hover:bg-[var(--ink-75)]"
        >
          Sign In
        </a>
        <a
          href="/sign-up"
          className="flex items-center justify-center gap-2 rounded-[15px] bg-[var(--ink-800)] px-5 py-2.5 text-[15px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-lg"
        >
          Get Started
        </a>
      </div>
    );
  }

  const initial = (user.email?.[0] || "U").toUpperCase();

  return (
    <div className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        className="flex items-center gap-2.5 rounded-[15px] border border-[var(--ink-200)] bg-white px-3 py-2 transition-all hover:bg-[var(--ink-75)]"
      >
        <div className="flex size-7 items-center justify-center rounded-full bg-[var(--ink-800)] text-[12px] font-bold text-white">
          {initial}
        </div>
        <span className="max-w-[120px] truncate text-[13px] font-medium text-[var(--ink-700)]">
          {user.email?.split("@")[0]}
        </span>
        <svg
          className={`size-3.5 text-[var(--ink-400)] transition-transform ${menuOpen ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2.5}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 8.25l-7.5 7.5-7.5-7.5"
          />
        </svg>
      </button>

      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuOpen(false)}
          />
          <div
            className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[200px] rounded-xl border border-[var(--ink-200)] bg-white p-1.5 shadow-xl"
          >
            <div className="border-b border-[var(--ink-100)] px-3 py-2">
              <p className="text-[12px] text-[var(--ink-400)]">Signed in as</p>
              <p className="truncate text-[13px] font-medium text-[var(--ink-700)]">
                {user.email}
              </p>
            </div>
            <a
              href="/caption"
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-[var(--ink-700)] transition-colors hover:bg-[var(--ink-75)]"
              onClick={() => setMenuOpen(false)}
            >
              <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
              </svg>
              Caption Generator
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-red-600 transition-colors hover:bg-red-50"
            >
              <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
              </svg>
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
