"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
    <main className="min-h-screen bg-[#FFF9F3] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white rounded-3xl overflow-hidden shadow-xl border border-[#E8D9E5]">
        {/* LEFT PANEL */}
        <div className="bg-[#542F62] text-white p-10 md:p-14 flex flex-col justify-between">
          <Link href="/" className="text-3xl font-black">
            Share<span className="text-[#E6A5D0]">Shelf.</span>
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

            <p className="text-[#F1DFEF] mt-6 text-lg leading-relaxed">
              A campus community where useful things find new hands.
              Borrow, lend, exchange and discover what your campus has to offer.
            </p>
          </div>

          <p className="text-sm text-[#EBD9EC]">
            Built for students, powered by sharing.
          </p>
        </div>

        {/* RIGHT PANEL */}
        <div className="p-8 md:p-12">
          <Link
            href="/"
            className="text-sm font-semibold text-[#542F62] hover:text-[#8B5D91]"
          >
            ← Back to home
          </Link>

          <div className="mt-8">
            <p className="text-sm font-bold text-[#8B5D91] uppercase tracking-wider">
              Welcome to ShareShelf
            </p>

            <h2 className="text-3xl font-black text-[#542F62] mt-2">
              {isSignup ? "Create your account" : "Welcome back"}
            </h2>

            <p className="text-[#756879] mt-2">
              {isSignup
                ? "Join your campus sharing community across any device."
                : "Log in to continue to your campus community."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isSignup && (
              <div>
                <label className="block text-sm font-bold text-[#35283A] mb-2">
                  Full Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full rounded-xl border border-[#D9C6D8] bg-white px-4 py-3 text-[#35283A] placeholder:text-[#8A7C8D] outline-none focus:border-[#542F62] focus:ring-2 focus:ring-[#542F62]/10"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[#35283A] mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                required
                className="w-full rounded-xl border border-[#D9C6D8] bg-white px-4 py-3 text-[#35283A] placeholder:text-[#8A7C8D] outline-none focus:border-[#542F62] focus:ring-2 focus:ring-[#542F62]/10"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#35283A] mb-2">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
                className="w-full rounded-xl border border-[#D9C6D8] bg-white px-4 py-3 text-[#35283A] placeholder:text-[#8A7C8D] outline-none focus:border-[#542F62] focus:ring-2 focus:ring-[#542F62]/10"
              />
            </div>

            {error && (
              <div className="bg-[#FCE9E8] border border-[#E8B8B8] text-[#8B2E3A] rounded-xl p-3 text-sm font-semibold">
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
              className="w-full bg-[#542F62] text-white py-3.5 rounded-xl font-bold hover:bg-[#3E214B] transition disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isSignup
                ? "Create Account"
                : "Log In"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#756879]">
            {isSignup ? "Already have an account?" : "New to ShareShelf?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setNotice("");
              }}
              className="font-bold text-[#542F62] hover:text-[#8B5D91]"
            >
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </div>

          <div className="mt-8 rounded-2xl bg-[#F5EDF5] p-4 text-xs text-[#542F62] leading-5">
            <strong>Cloud Sync Enabled:</strong> Your account, listings, photos,
            requests, and messages are stored securely in Supabase and sync
            across devices.
          </div>
        </div>
      </div>
    </main>
  );
}
