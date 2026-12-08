"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/useAuthUser";
import { createWantedRequest } from "@/lib/marketplace";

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
    <main className="min-h-screen bg-[#FFF9F3] px-5 py-10 text-[#542F62]">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-bold hover:text-[#AF68A2]">
          ← Back to ShareShelf
        </Link>

        <div className="mt-6 rounded-3xl border border-[#EADDE8] bg-white p-6 shadow-sm sm:p-9">
          {submitted ? (
            <div className="py-10 text-center">
              <div className="text-5xl">🎉</div>
              <h1 className="mt-4 text-2xl font-extrabold">
                Your wanted request is live!
              </h1>
              <p className="mt-2 text-sm text-[#765B83]">
                Students across campus can now see it under Looking For on the
                homepage.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white hover:bg-[#3E214B]"
                >
                  View Homepage
                </button>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-[#DCCBDD] px-6 py-3 text-sm font-bold text-[#542F62] hover:bg-[#F3E4F2]"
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

                <p className="mt-2 text-sm leading-6 text-[#765B83]">
                  Can&apos;t find what you need? Tell the campus community what
                  you&apos;re looking for.
                </p>
              </div>

              {!authLoading && !user && (
                <div className="mb-6 rounded-xl border border-[#E8B8B8] bg-[#FCE9E8] p-4 text-sm text-[#542F62]">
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
                    className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2] focus:ring-2 focus:ring-[#AF68A2]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Category
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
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
                              ? "border-[#542F62] bg-[#542F62] text-white"
                              : "border-[#DCCBDD] bg-[#FFFCFA] text-[#765B83] hover:bg-[#F3E4F2]"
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
                    className="w-full resize-y rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2] focus:ring-2 focus:ring-[#AF68A2]/20"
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
                    className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
                  />
                </div>

                <div className="rounded-xl bg-[#F3E4F2] p-4 text-sm leading-6 text-[#542F62]">
                  <strong>📣 Your request will be visible on ShareShelf.</strong>
                  <br />
                  Other students who have the item can contact you or list it
                  directly for you.
                </div>

                {error && (
                  <div className="rounded-xl border border-[#E8B8B8] bg-[#FCE9E8] p-3 text-sm font-semibold text-[#8B2E3A]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!user || submitting}
                  className="w-full rounded-xl bg-[#542F62] px-5 py-4 font-bold text-white transition hover:bg-[#3E214B] disabled:cursor-not-allowed disabled:opacity-50"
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
