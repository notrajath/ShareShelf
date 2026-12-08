"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, signup } from "@/lib/localAuth";
import { ensureDemoData, loginAsDemoStudent } from "@/lib/demoSeed";

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleDemoLogin(which: "studentA" | "studentB") {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await loginAsDemoStudent(which);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetDemo() {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await ensureDemoData(true);
      setNotice("Demo accounts, listings, and requests have been reset.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSignup) {
        await signup(name, email, password);
      } else {
        await login(email, password);
      }

      router.push("/");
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
                ? "Join your campus sharing community."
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
                placeholder="you@example.com"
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
                placeholder="Enter your password"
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
              }}
              className="font-bold text-[#542F62] hover:text-[#8B5D91]"
            >
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </div>

          <div className="mt-8 rounded-2xl bg-[#F5EDF5] p-4 text-sm text-[#542F62]">
            <p className="font-bold">Quick DTL Demo Mode</p>
            <p className="mt-1 text-xs text-[#756879]">
              Try a 2-student lending &amp; requesting flow instantly (accounts
              are stored locally in this browser).
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("studentA")}
                className="rounded-lg bg-[#542F62] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#3E214B] disabled:opacity-60"
              >
                Demo as Aarav (Lender)
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("studentB")}
                className="rounded-lg bg-[#AF68A2] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#92528A] disabled:opacity-60"
              >
                Demo as Maya (Borrower)
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleResetDemo}
                className="rounded-lg border border-[#D9C6D8] bg-white px-3 py-2 text-xs font-bold text-[#542F62] transition hover:bg-[#FFF9F3] disabled:opacity-60"
              >
                Reset Demo Data
              </button>
            </div>
            {notice && (
              <p className="mt-2 text-xs font-semibold text-green-700">
                {notice}
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}