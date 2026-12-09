"use client";

import { useState } from "react";
import Link from "next/link";
import {
  getListingLifecycle,
  getUniqueBidderBids,
  parseBasePrice,
  placeBid,
} from "@/lib/marketplace";
import type { AuthUser, Listing, ListingBid } from "@/lib/types";

type AuctionBiddingPanelProps = {
  listing: Listing;
  currentUser: AuthUser | null;
  bids: ListingBid[];
  onBidPlaced?: (bid: ListingBid) => void;
};

export default function AuctionBiddingPanel({
  listing,
  currentUser,
  bids,
  onBidPlaced,
}: AuctionBiddingPanelProps) {
  const uniqueBids = getUniqueBidderBids(bids);
  const highestBid = uniqueBids.length > 0 ? uniqueBids[0] : null;
  const basePrice = parseBasePrice(listing.price);
  const referenceAmount = highestBid ? highestBid.amount : basePrice;
  const minAllowed = highestBid
    ? highestBid.amount + 1
    : Math.max(1, basePrice);

  const [customAmount, setCustomAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successNotice, setSuccessNotice] = useState("");

  const isOwnListing = Boolean(currentUser && listing.ownerId === currentUser.id);
  const lifecycle = getListingLifecycle(listing);
  const isReserved = lifecycle.effectiveStatus === "Reserved";
  const isUnavailable = lifecycle.effectiveStatus === "Unavailable";
  const isAlreadyHighest = Boolean(
    currentUser && highestBid && highestBid.bidderId === currentUser.id
  );

  async function submitBid(amount: number) {
    setError("");
    setSuccessNotice("");

    if (!currentUser) {
      setError("Please log in to place a bid.");
      return;
    }

    if (isOwnListing) {
      setError("You cannot bid on your own listing.");
      return;
    }

    if (isUnavailable) {
      setError("Bidding is closed because this item is no longer available.");
      return;
    }

    if (!Number.isFinite(amount) || amount < minAllowed) {
      setError(`Your bid must be at least ₹${minAllowed}.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await placeBid({
        listingId: listing.id,
        bidderId: currentUser.id,
        bidderName: currentUser.name,
        bidderEmail: currentUser.email,
        amount,
      });
      setCustomAmount("");
      setSuccessNotice(`Bid placed: ₹${created.amount}!`);
      onBidPlaced?.(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not place bid."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(customAmount);
    void submitBid(numeric);
  }

  return (
    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-warm-tint)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
            🔨 Live Auction Bidding
          </p>
          {highestBid ? (
            <p className="mt-1 text-lg font-black text-[var(--text-main)]">
              Current Highest: ₹{highestBid.amount}{" "}
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                by {highestBid.bidderName}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-base font-extrabold text-[var(--text-main)]">
              {basePrice > 0
                ? `Starting around ₹${basePrice} · No bids yet`
                : "No bids yet — place the opening bid!"}
            </p>
          )}
        </div>

        <span className="rounded-full bg-[var(--bg-card)] px-3 py-1 text-xs font-bold text-[var(--text-main)] border border-[var(--border-soft)]">
          {uniqueBids.length} {uniqueBids.length === 1 ? "bidder" : "bidders"}
        </span>
      </div>

      {!isOwnListing && isReserved && (
        <div className="mt-3 rounded-xl bg-[var(--bg-card)] p-3 text-xs font-semibold text-amber-800">
          ⏳ Bidding is paused while this item is on a 24-hour hold for an
          accepted bidder.
        </div>
      )}

      {!isOwnListing && !isUnavailable && !isReserved && (
        <>
          {!currentUser ? (
            <div className="mt-3 rounded-xl bg-[var(--bg-card)] p-3 text-xs text-[var(--text-main)]">
              <Link href="/login" className="font-bold underline">
                Log in
              </Link>{" "}
              to place a bid or increase the price.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {[5, 10, 20].map((step) => {
                  const nextAmount = referenceAmount + step;
                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitBid(nextAmount)}
                      className="rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-extrabold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      +₹{step} (₹{nextAmount})
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleCustomSubmit} className="flex gap-2">
                <input
                  type="number"
                  min={minAllowed}
                  step="1"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder={`Enter custom amount (min ₹${minAllowed})`}
                  className="flex-1 min-w-0 rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                />
                <button
                  type="submit"
                  disabled={submitting || !customAmount}
                  className="rounded-xl bg-[var(--accent-secondary)] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? "..." : "Place Bid"}
                </button>
              </form>

              {isAlreadyHighest && (
                <p className="text-xs font-bold text-green-700">
                  ✓ You currently hold the highest bid!
                </p>
              )}
            </div>
          )}
        </>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      {successNotice && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-800">
          {successNotice}
        </p>
      )}

      {uniqueBids.length > 0 && (
        <div className="mt-4 border-t border-[var(--border-soft)] pt-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Top Bidders (Unique Highest Bids)
          </p>
          <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto">
            {uniqueBids.slice(0, 8).map((bid, index) => (
              <div
                key={bid.bidderId}
                className="flex items-center justify-between rounded-lg bg-[var(--bg-card)] px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-[var(--text-main)]">
                  {index === 0 ? "🏆 " : `${index + 1}. `}
                  {bid.bidderName}
                </span>
                <span className="font-black text-[var(--text-accent)]">
                  ₹{bid.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
