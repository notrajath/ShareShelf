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
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8A4E82]">
            Reverse Marketplace
          </p>

          <h2 className="mt-2 text-3xl font-black text-[#542F62]">
            Looking For 🔎
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#6D5578]">
            Need something? See what other students are looking for, respond by
            email, or list the item directly.
          </p>
        </div>

        <Link
          href="/wanted"
          className="rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#3E214B]"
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
              className="w-full sm:max-w-sm rounded-xl border border-[#EBD5D9] bg-[#FFF9F3] px-4 py-2.5 text-sm text-[#542F62] placeholder:text-[#8E7389] outline-none focus:border-[#AF68A2]"
            />

            <span className="text-xs font-bold text-[#6D55A1]">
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
                    ? "bg-[#6D55A1] text-white"
                    : "border border-[#EBD5D9] bg-[#FFF9F3] text-[#542F62] hover:border-[#D8869D]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl border border-[#EBD5D9] bg-[#FFF9F3] animate-pulse" />
      ) : openRequests.length === 0 ? (
        <div className="rounded-2xl border border-[#EBD5D9] bg-[#FFF9F3] p-8 text-center">
          <div className="text-4xl">🔎</div>

          <h3 className="mt-3 font-extrabold text-[#542F62]">
            No requests posted yet
          </h3>

          <p className="mt-2 text-sm text-[#765B83]">
            Be the first to post something you&apos;re looking for!
          </p>

          <Link
            href="/wanted"
            className="mt-4 inline-block font-bold text-[#6D55A1] hover:underline"
          >
            Post the first request →
          </Link>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-[#EBD5D9] bg-[#FFF9F3] p-8 text-center">
          <p className="font-bold text-[#542F62]">
            No wanted requests match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}
            className="mt-3 text-xs font-bold text-[#6D55A1] underline"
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
                className="flex flex-col rounded-2xl border border-[#EBD5D9] bg-[#FFF9F3] p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#542F62]">
                    {request.category}
                  </span>

                  <span className="rounded-full bg-[#FFF0D9] px-3 py-1 text-xs font-bold text-[#8A5A12]">
                    {request.type}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#542F62]">
                  {request.itemName}
                </h3>

                <p className="mt-3 min-h-16 text-sm leading-6 text-[#6D5578]">
                  {request.description}
                </p>

                {request.deadline && (
                  <p className="mt-3 text-xs font-semibold text-[#8A4E82]">
                    📅 Needed by: {request.deadline}
                  </p>
                )}

                <div className="mt-auto border-t border-[#EBD5D9] pt-4">
                  <p className="text-xs text-[#765B83]">Posted by</p>

                  <p className="mt-1 font-bold text-[#542F62]">
                    {request.requesterName}
                  </p>

                  {isOwnRequest ? (
                    <button
                      type="button"
                      onClick={() => void handleFulfill(request.id)}
                      className="mt-4 block w-full rounded-xl border border-[#D9C6D8] bg-white px-4 py-3 text-center text-sm font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                    >
                      ✓ Mark as Fulfilled
                    </button>
                  ) : (
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      {request.requesterEmail && (
                        <a
                          href={`mailto:${request.requesterEmail}?subject=${encodeURIComponent(
                            `Response to your ShareShelf request: ${request.itemName}`
                          )}`}
                          className="flex-1 rounded-xl bg-[#AF68A2] px-3 py-2.5 text-center text-xs font-bold text-white transition hover:bg-[#92528A]"
                        >
                          I Have This — Email
                        </a>
                      )}
                      <Link
                        href={prefillHref}
                        className="flex-1 rounded-xl border border-[#D9C6D8] bg-white px-3 py-2.5 text-center text-xs font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                      >
                        + List Item
                      </Link>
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
