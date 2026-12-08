"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ThemeSwitcher from "@/components/ThemeSwitcher";

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (signUpError) {
          throw new Error(signUpError.message);
        }

        if (data.session) {
          router.push("/");
          router.refresh();
          return;
        }

        setNotice(
          "Account created! Check your email inbox to confirm your address, then log in."
        );
        setIsSignup(false);
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (signInError) {
          throw new Error(signInError.message);
        }

        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg-page-alt)] flex items-center justify-center px-5 py-10 transition-colors duration-300">
      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-[var(--bg-card)] rounded-3xl overflow-hidden shadow-xl border border-[var(--border-soft)]">
        {/* LEFT PANEL */}
        <div
          className="text-white p-10 md:p-14 flex flex-col justify-between"
          style={{ background: "var(--hero-gradient)" }}
        >
          <Link href="/" className="text-3xl font-black">
            Share<span style={{ color: "var(--text-hero-highlight)" }}>Shelf.</span>
          </Link>

          <div className="my-12">
            <div className="text-5xl mb-6">📚</div>

            <h1 className="text-4xl font-black leading-tight">
              Share more.
              <br />
              Waste less.
              <br />
              Grow together.
            </h1>

            <p className="text-white/90 mt-6 text-lg leading-relaxed">
              A campus community where useful things find new hands.
              Borrow, lend, exchange and discover what your campus has to offer.
            </p>
          </div>

          <p className="text-sm text-white/85">
            Built for students, powered by sharing.
          </p>
        </div>

        {/* RIGHT PANEL */}
        <div className="p-8 md:p-12">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent-highlight)]"
            >
              ← Back to home
            </Link>

            <ThemeSwitcher />
          </div>

          <div className="mt-8">
            <p className="text-sm font-bold text-[var(--text-accent)] uppercase tracking-wider">
              Welcome to ShareShelf
            </p>

            <h2 className="text-3xl font-black text-[var(--text-main)] mt-2">
              {isSignup ? "Create your account" : "Welcome back"}
            </h2>

            <p className="text-[var(--text-muted)] mt-2">
              {isSignup
                ? "Join your campus sharing community across any device."
                : "Log in to continue to your campus community."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isSignup && (
              <div>
                <label className="block text-sm font-bold text-[var(--text-strong)] mb-2">
                  Full Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[var(--text-strong)] mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                required
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--text-strong)] mb-2">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm font-semibold">
                {error}
              </div>
            )}

            {notice && (
              <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-3 text-sm font-semibold">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[var(--accent-primary)] text-white py-3.5 rounded-xl font-bold hover:opacity-90 transition disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isSignup
                ? "Create Account"
                : "Log In"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[var(--text-muted)]">
            {isSignup ? "Already have an account?" : "New to ShareShelf?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setNotice("");
              }}
              className="font-bold text-[var(--text-main)] hover:text-[var(--accent-highlight)]"
            >
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </div>

          <div className="mt-8 rounded-2xl bg-[var(--bg-soft)] p-4 text-xs text-[var(--text-main)] leading-5">
            <strong>Cloud Sync Enabled:</strong> Your account, listings, photos,
            requests, and messages are stored securely in Supabase and sync
            across devices.
          </div>
        </div>
      </div>
    </main>
  );
}
