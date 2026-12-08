"use client";

import { useEffect, useState } from "react";
import { getWantedRequests, WantedRequest } from "@/lib/localWantedRequests";

export default function WantedRequestsSection() {
  const [requests, setRequests] = useState<WantedRequest[]>([]);

  useEffect(() => {
    setRequests(getWantedRequests());
  }, []);

  const openRequests = requests.filter(
    (request) => request.status === "Open"
  );

  return (
    <section className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-[#AF68A2]">
            Reverse Marketplace
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-[#542F62]">
            Looking For 🔎
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#8A7192]">
            Need something? See what other students are looking for
            and help them find it.
          </p>
        </div>

        <a
          href="/wanted"
          className="rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#3E214B]"
        >
          + Post a Request
        </a>
      </div>

      {openRequests.length === 0 ? (
        <div className="rounded-2xl border border-[#EADDE8] bg-white p-8 text-center">
          <div className="text-4xl">🔎</div>

          <h3 className="mt-3 font-extrabold text-[#542F62]">
            No requests posted yet
          </h3>

          <p className="mt-2 text-sm text-[#8A7192]">
            Be the first to post something you're looking for!
          </p>

          <a
            href="/wanted"
            className="mt-4 inline-block font-bold text-[#AF68A2] hover:underline"
          >
            Post the first request →
          </a>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {openRequests.map((request) => (
            <article
              key={request.id}
              className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#76518D]">
                  {request.category}
                </span>

                <span className="rounded-full bg-[#FFF0D9] px-3 py-1 text-xs font-bold text-[#94651D]">
                  {request.type}
                </span>
              </div>

              <h3 className="mt-4 text-xl font-extrabold text-[#542F62]">
                {request.itemName}
              </h3>

              <p className="mt-3 min-h-16 text-sm leading-6 text-[#765B83]">
                {request.description}
              </p>

              {request.deadline && (
                <p className="mt-3 text-xs font-semibold text-[#AF68A2]">
                  📅 Needed by: {request.deadline}
                </p>
              )}

              <div className="mt-4 border-t border-[#F0E6F0] pt-4">
                <p className="text-xs text-[#8A7192]">
                  Posted by
                </p>

                <p className="mt-1 font-bold text-[#542F62]">
                  {request.requesterName}
                </p>

                <a
                  href={`mailto:${request.requesterEmail}?subject=${encodeURIComponent(
                    `Response to your ShareShelf request: ${request.itemName}`
                  )}`}
                  className="mt-4 block rounded-xl bg-[#AF68A2] px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-[#92528A]"
                >
                  I Have This — Respond
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}