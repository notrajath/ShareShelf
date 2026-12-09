"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/useAuthUser";
import {
  fetchWantedRequests,
  setWantedRequestStatus,
} from "@/lib/marketplace";
import type { WantedRequest } from "@/lib/types";
import WantedChatPanel from "@/components/WantedChatPanel";

const WANTED_CATEGORIES = [
  "All",
  "Books",
  "Electronics",
  "Stationery",
  "Sports",
  "Fashion",
  "Hostel Essentials",
  "Tools & Equipment",
  "Other",
];

function mapWantedTypeToListingMode(type: WantedRequest["type"]) {
  if (type === "Buy") return "Sell";
  if (type === "Free") return "Giveaway";
  return type;
}

export default function WantedRequestsSection() {
  const { user: currentUser } = useAuthUser();
  const [requests, setRequests] = useState<WantedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openChatWantedId, setOpenChatWantedId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      try {
        const data = await fetchWantedRequests();
        if (active) setRequests(data);
      } catch {
        // Keep empty list gracefully if not yet configured
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const channel = supabase
      .channel("public:wanted_requests")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wanted_requests" },
        () => {
          void load();
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const openRequests = requests.filter(
    (request) => request.status === "Open"
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filteredRequests = openRequests.filter((request) => {
    const matchesSearch =
      !normalizedSearch ||
      request.itemName.toLowerCase().includes(normalizedSearch) ||
      request.description.toLowerCase().includes(normalizedSearch) ||
      request.requesterName.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      activeCategory === "All" || request.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  async function handleFulfill(id: string) {
    await setWantedRequestStatus(id, "Fulfilled");
    setRequests((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "Fulfilled" } : item
      )
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 pb-20">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--text-accent)]">
            Reverse Marketplace
          </p>

          <h2 className="mt-2 text-3xl font-black text-[var(--text-main)]">
            Looking For 🔎
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
            Need something? See what other students are looking for, respond by
            email, or list the item directly.
          </p>
        </div>

        <Link
          href="/wanted"
          className="rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
        >
          + Post a Request
        </Link>
      </div>

      {openRequests.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search wanted items..."
              className="w-full sm:max-w-sm rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-highlight)]"
            />

            <span className="text-xs font-bold text-[var(--text-accent)]">
              {filteredRequests.length}{" "}
              {filteredRequests.length === 1 ? "request" : "requests"} open
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {WANTED_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  activeCategory === category
                    ? "bg-[var(--accent-secondary)] text-white"
                    : "border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--accent-coral)]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] animate-pulse" />
      ) : openRequests.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="text-4xl">🔎</div>

          <h3 className="mt-3 font-extrabold text-[var(--text-main)]">
            No requests posted yet
          </h3>

          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Be the first to post something you&apos;re looking for!
          </p>

          <Link
            href="/wanted"
            className="mt-4 inline-block font-bold text-[var(--text-accent)] hover:underline"
          >
            Post the first request →
          </Link>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-bold text-[var(--text-main)]">
            No wanted requests match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}
            className="mt-3 text-xs font-bold text-[var(--text-accent)] underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRequests.map((request) => {
            const isOwnRequest = Boolean(
              currentUser && request.requesterId === currentUser.id
            );

            const prefillHref = `/list?item=${encodeURIComponent(
              request.itemName
            )}&category=${encodeURIComponent(
              request.category
            )}&mode=${encodeURIComponent(
              mapWantedTypeToListingMode(request.type)
            )}`;

            return (
              <article
                key={request.id}
                className="flex flex-col rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-xs font-bold text-[var(--text-main)]">
                    {request.category}
                  </span>

                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    {request.type}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[var(--text-main)]">
                  {request.itemName}
                </h3>

                <p className="mt-3 min-h-16 text-sm leading-6 text-[var(--text-muted)]">
                  {request.description}
                </p>

                {request.deadline && (
                  <p className="mt-3 text-xs font-semibold text-[var(--text-accent)]">
                    📅 Needed by: {request.deadline}
                  </p>
                )}

                <div className="mt-auto border-t border-[var(--border-soft)] pt-4">
                  <p className="text-xs text-[var(--text-muted)]">Posted by</p>

                  <p className="mt-1 font-bold text-[var(--text-main)]">
                    {request.requesterName}
                  </p>

                  {isOwnRequest ? (
                    <button
                      type="button"
                      onClick={() => void handleFulfill(request.id)}
                      className="mt-4 block w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-center text-sm font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                    >
                      ✓ Mark as Fulfilled
                    </button>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        {currentUser ? (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenChatWantedId((prev) =>
                                prev === request.id ? null : request.id
                              )
                            }
                            className="flex-1 rounded-xl bg-[var(--accent-highlight)] px-3 py-2.5 text-center text-xs font-bold text-white transition hover:opacity-90 cursor-pointer"
                          >
                            {openChatWantedId === request.id
                              ? "Hide Chat"
                              : "💬 I Have This — Chat"}
                          </button>
                        ) : (
                          <Link
                            href="/login"
                            className="flex-1 rounded-xl bg-[var(--accent-highlight)] px-3 py-2.5 text-center text-xs font-bold text-white transition hover:opacity-90"
                          >
                            💬 I Have This — Chat
                          </Link>
                        )}
                        <Link
                          href={prefillHref}
                          className="flex-1 rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2.5 text-center text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                        >
                          + List Item
                        </Link>
                      </div>

                      {currentUser && openChatWantedId === request.id && (
                        <WantedChatPanel
                          wantedId={request.id}
                          wantedItemName={request.itemName}
                          posterId={request.requesterId}
                          posterName={request.requesterName}
                          helperId={currentUser.id}
                          helperName={currentUser.name}
                          currentUser={currentUser}
                        />
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
