"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBackground } from "@/components/PageBackground";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || email.split("@")[0],
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      // Auto-confirmed — go straight to caption generator
      router.push("/caption");
      router.refresh();
    }
  };

  return (
    <>
      <SiteHeader />
      <main
        className="relative flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "var(--surface-page)" }}
      >
        <PageBackground />

        <div
          className="relative z-[1] mx-4 w-full max-w-[440px] rounded-[24px] border border-[var(--ink-200)] bg-white p-8"
          style={{
            boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
          }}
        >
          <div className="mb-6 text-center">
            <h1 className="font-serif text-[28px] text-[var(--ink-800)]">
              Create your account
            </h1>
            <p className="mt-1 text-[14px] text-[var(--ink-500)]">
              Sign up to start generating captions
            </p>
          </div>

          <form onSubmit={handleSignUp} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="fullName"
                className="text-[13px] font-medium text-[var(--ink-600)]"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="h-11 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[14px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-[13px] font-medium text-[var(--ink-600)]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="h-11 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[14px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="text-[13px] font-medium text-[var(--ink-600)]"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="At least 6 characters"
                className="h-11 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 text-[14px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-[48px] items-center justify-center rounded-2xl bg-[var(--ink-800)] text-[15px] font-medium text-white transition-all hover:bg-[var(--ink-900)] disabled:opacity-60"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating account...
                </span>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[var(--ink-500)]">
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-[var(--ink-800)] underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
