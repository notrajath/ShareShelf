"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/useAuthUser";
import { createWantedRequest } from "@/lib/marketplace";
import ThemeSwitcher from "@/components/ThemeSwitcher";

export default function WantedPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuthUser();
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Books");
  const [type, setType] = useState<"Borrow" | "Buy" | "Exchange" | "Free">(
    "Borrow"
  );
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in before posting a request.");
      return;
    }

    if (!itemName.trim() || !description.trim()) {
      setError("Please fill in the item name and description.");
      return;
    }

    setSubmitting(true);
    try {
      await createWantedRequest({
        requesterId: user.id,
        requesterName: user.name,
        requesterEmail: user.email,
        itemName: itemName.trim(),
        category,
        type,
        description: description.trim(),
        deadline,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to post wanted request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg-page-alt)] px-5 py-10 text-[var(--text-main)] transition-colors duration-300">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-sm font-bold hover:text-[var(--accent-highlight)]">
            ← Back to ShareShelf
          </Link>
          <ThemeSwitcher />
        </div>

        <div className="mt-6 rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6 shadow-sm sm:p-9">
          {submitted ? (
            <div className="py-10 text-center">
              <div className="text-5xl">🎉</div>
              <h1 className="mt-4 text-2xl font-extrabold">
                Your wanted request is live!
              </h1>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Students across campus can now see it under Looking For on the
                homepage.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white hover:opacity-90"
                >
                  View Homepage
                </button>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-[var(--border-input)] px-6 py-3 text-sm font-bold text-[var(--text-main)] hover:bg-[var(--bg-soft)]"
                >
                  Manage in Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <div className="text-4xl">🔎</div>

                <h1 className="mt-3 text-3xl font-extrabold">
                  Post a Request
                </h1>

                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                  Can&apos;t find what you need? Tell the campus community what
                  you&apos;re looking for.
                </p>
              </div>

              {!authLoading && !user && (
                <div className="mb-6 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-warm-tint)] p-4 text-sm text-[var(--text-main)]">
                  You&apos;re not logged in yet. Please{" "}
                  <Link href="/login" className="font-bold underline">
                    log in or sign up
                  </Link>{" "}
                  before posting a request.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-bold">
                    What item are you looking for? *
                  </label>

                  <input
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Scientific Calculator"
                    required
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Category
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  >
                    <option>Books</option>
                    <option>Electronics</option>
                    <option>Stationery</option>
                    <option>Sports</option>
                    <option>Fashion</option>
                    <option>Hostel Essentials</option>
                    <option>Tools & Equipment</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    What are you looking to do?
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    {(["Borrow", "Buy", "Exchange", "Free"] as const).map(
                      (option) => (
                        <button
                          type="button"
                          key={option}
                          onClick={() => setType(option)}
                          className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                            type === option
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                              : "border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-soft)]"
                          }`}
                        >
                          {option === "Borrow" && "🤝 "}
                          {option === "Buy" && "💰 "}
                          {option === "Exchange" && "🔄 "}
                          {option === "Free" && "🎁 "}
                          {option}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Additional Details *
                  </label>

                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    required
                    placeholder="Describe what you need, why you need it, and any specific requirements..."
                    className="w-full resize-y rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Needed by (optional)
                  </label>

                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>

                <div className="rounded-xl bg-[var(--bg-soft)] p-4 text-sm leading-6 text-[var(--text-main)]">
                  <strong>📣 Your request will be visible on ShareShelf.</strong>
                  <br />
                  Other students who have the item can contact you or list it
                  directly for you.
                </div>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!user || submitting}
                  className="w-full rounded-xl bg-[var(--accent-primary)] px-5 py-4 font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Posting..." : "Post My Request"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
