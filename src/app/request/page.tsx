"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/useAuthUser";
import {
  createItemRequest,
  fetchActiveRequestForListing,
  fetchBidsForListing,
  fetchListingById,
  getListingLifecycle,
  getUnavailableLabel,
  parseBasePrice,
} from "@/lib/marketplace";
import type { ItemRequest, Listing, ListingBid } from "@/lib/types";
import AuctionBiddingPanel from "@/components/AuctionBiddingPanel";
import ThemeSwitcher from "@/components/ThemeSwitcher";

function getModeFieldConfig(mode: string) {
  switch (mode) {
    case "Sell":
      return {
        label: "Preferred pickup / payment note",
        placeholder: "e.g. Today evening at library, UPI or cash",
        required: false,
        defaultValue: "One-time purchase",
      };
    case "Giveaway":
      return {
        label: "When can you pick it up?",
        placeholder: "e.g. Today after 5 PM near main gate",
        required: false,
        defaultValue: "Flexible pickup",
      };
    case "Exchange":
      return {
        label: "What item are you offering in exchange?",
        placeholder: "e.g. Engineering Physics textbook (clean condition)",
        required: true,
        defaultValue: "",
      };
    default:
      return {
        label: "How long do you need it?",
        placeholder: "e.g. 3 days, one week, until Friday",
        required: true,
        defaultValue: "",
      };
  }
}

function RequestPageContent() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuthUser();

  const listingIdParam = searchParams.get("listingId");
  const itemParam = searchParams.get("item");

  const [listing, setListing] = useState<Listing | null>(null);
  const [bids, setBids] = useState<ListingBid[]>([]);
  const [existingRequest, setExistingRequest] = useState<ItemRequest | null>(
    null
  );
  const [loadingListing, setLoadingListing] = useState(Boolean(listingIdParam));
  const [durationOrNote, setDurationOrNote] = useState("");
  const [rentalDays, setRentalDays] = useState("1");
  const [offerAmount, setOfferAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!listingIdParam) return;
    const supabase = createClient();
    let active = true;

    async function load() {
      try {
        const [fetched, fetchedBids] = await Promise.all([
          fetchListingById(listingIdParam!),
          fetchBidsForListing(listingIdParam!),
        ]);
        if (!active) return;
        setListing(fetched);
        setBids(fetchedBids);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load listing."
          );
        }
      } finally {
        if (active) setLoadingListing(false);
      }
    }

    void load();

    const channel = supabase
      .channel(`request-bids:${listingIdParam}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bids",
          filter: `listing_id=eq.${listingIdParam}`,
        },
        async () => {
          const updatedBids = await fetchBidsForListing(listingIdParam!);
          if (active) setBids(updatedBids);
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [listingIdParam]);

  useEffect(() => {
    if (!listingIdParam || !user) return;
    let active = true;

    async function checkExisting() {
      try {
        const found = await fetchActiveRequestForListing(
          listingIdParam!,
          user!.id
        );
        if (active) setExistingRequest(found);
      } catch {
        // Ignore non-critical check errors
      }
    }

    void checkExisting();
    return () => {
      active = false;
    };
  }, [listingIdParam, user]);

  const itemName = listing?.name || itemParam || "Selected item";
  const supportsBidding = Boolean(listing?.bidding);
  const lifecycle = listing ? getListingLifecycle(listing) : null;
  const isReserved = lifecycle?.effectiveStatus === "Reserved";
  const isUnavailable = lifecycle?.effectiveStatus === "Unavailable";
  const isOwnListing = Boolean(user && listing && listing.ownerId === user.id);
  const isPerDayRent = Boolean(
    listing?.mode === "Rent" && /\/\s*day/i.test(listing.price)
  );
  const perDayRate = listing ? parseBasePrice(listing.price) : 0;
  const parsedRentalDays = Math.max(1, Math.floor(Number(rentalDays) || 1));
  const modeField = getModeFieldConfig(listing?.mode || "Borrow");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in before sending a request.");
      return;
    }

    if (!listing) {
      setError("Listing not found or no longer available.");
      return;
    }

    if (isOwnListing) {
      setError("You cannot request your own listing.");
      return;
    }

    if (isUnavailable) {
      setError(
        `This item is already marked ${getUnavailableLabel(
          listing.mode
        ).toLowerCase()} by the owner.`
      );
      return;
    }

    if (existingRequest) {
      setError(
        `You already have a ${existingRequest.status} request for this item.`
      );
      return;
    }

    const finalDuration = isPerDayRent
      ? perDayRate > 0
        ? `${parsedRentalDays} ${
            parsedRentalDays === 1 ? "day" : "days"
          } (Est. ₹${parsedRentalDays * perDayRate})`
        : `${parsedRentalDays} ${parsedRentalDays === 1 ? "day" : "days"}`
      : durationOrNote.trim() || modeField.defaultValue;
    if (!isPerDayRent && modeField.required && !finalDuration) {
      setError(`Please fill in: ${modeField.label}`);
      return;
    }

    if (!message.trim()) {
      setError("Please enter a message to the owner.");
      return;
    }

    setSubmitting(true);
    try {
      await createItemRequest({
        listingId: listing.id,
        itemName: listing.name,
        ownerId: listing.ownerId,
        ownerName: listing.ownerName,
        ownerEmail: listing.ownerEmail,
        requesterId: user.id,
        requesterName: user.name,
        requesterEmail: user.email,
        duration: finalDuration,
        offerAmount: offerAmount.trim() || undefined,
        message: message.trim(),
      });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center p-6 transition-colors duration-300">
        <div className="max-w-lg w-full bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-soft)] shadow-xl p-10 text-center">
          <div className="text-6xl mb-5">🎉</div>

          <h1 className="text-3xl font-black text-[var(--text-main)]">
            Request sent successfully!
          </h1>

          <p className="text-[var(--text-muted)] mt-4 leading-7">
            Your request for <strong>{itemName}</strong> has been saved.
            You can chat with the owner and view pickup details once accepted
            from your dashboard.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/dashboard"
              className="flex-1 bg-[var(--accent-secondary)] text-white py-3 rounded-xl font-bold hover:opacity-90 transition"
            >
              Go to Dashboard
            </Link>

            <Link
              href="/"
              className="flex-1 border border-[var(--border-input)] text-[var(--text-main)] py-3 rounded-xl font-bold hover:bg-[var(--bg-soft)] transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] p-6 transition-colors duration-300">
      <div className="max-w-2xl mx-auto py-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-[var(--accent-secondary)] font-bold hover:text-[var(--accent-highlight)]"
          >
            ← Back to ShareShelf
          </Link>
          <ThemeSwitcher />
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-3xl shadow-lg p-8 md:p-10 mt-6">
          <p className="text-xs font-black tracking-[0.2em] text-[var(--text-accent)]">
            CONNECT WITH YOUR CAMPUS
          </p>

          <h1 className="text-3xl font-black mt-3 text-[var(--text-main)]">
            {listing?.mode === "Sell"
              ? "Buy or Make a Bid"
              : supportsBidding
              ? "Request or Place a Bid"
              : "Request an Item"}
          </h1>

          <div className="bg-[var(--bg-soft-accent)] rounded-2xl p-5 mt-6">
            <p className="text-sm font-bold text-[var(--text-accent)]">
              {listing ? `${listing.mode.toUpperCase()} LISTING` : "ITEM DETAILS"}
            </p>
            <h2 className="text-xl font-black text-[var(--text-main)] mt-2">
              {loadingListing ? "Loading item..." : itemName}
            </h2>
            {listing ? (
              <p className="text-sm text-[var(--text-muted)] mt-1">
                Listed by <strong>{listing.ownerName}</strong> ({listing.mode} ·{" "}
                {listing.price}
                {listing.quantity > 1 ? ` · ${listing.quantity} available` : ""})
              </p>
            ) : !loadingListing ? (
              <p className="text-xs text-red-700 mt-1">
                Please select a valid listing from the homepage to send a request.
              </p>
            ) : null}
          </div>

          {!authLoading &&
            (user ? (
              <div className="mt-5 bg-[var(--bg-soft)] rounded-xl p-4 text-sm text-[var(--text-main)]">
                Requesting as <strong>{user.name}</strong> ({user.email})
              </div>
            ) : (
              <div className="mt-5 bg-[var(--bg-warm-tint)] rounded-xl p-4 text-sm text-[var(--text-main)]">
                You&apos;re not logged in. Please log in to submit a request or
                place a bid.
                <Link
                  href="/login"
                  className="block font-bold underline mt-2"
                >
                  Log in here →
                </Link>
              </div>
            ))}

          {isOwnListing && (
            <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
              This is your own listing. You can manage incoming requests and bids
              from your{" "}
              <Link href="/dashboard" className="font-bold underline">
                Dashboard
              </Link>
              .
            </div>
          )}

          {isReserved && listing && (
            <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
              ⏳ This item is currently on a 24-hour hold for another student.
              You can still submit a <strong>backup request</strong> in case the
              owner reverses that acceptance!
            </div>
          )}

          {isUnavailable && listing && (
            <div className="mt-5 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700 font-semibold">
              This item is currently marked{" "}
              {getUnavailableLabel(listing.mode).toLowerCase()} by its owner.
            </div>
          )}

          {listing && supportsBidding && (
            <div className="mt-6">
              <AuctionBiddingPanel
                listing={listing}
                currentUser={user}
                bids={bids}
                onBidPlaced={(bid) =>
                  setBids((prev) =>
                    [bid, ...prev].sort((a, b) => b.amount - a.amount)
                  )
                }
              />
            </div>
          )}

          {existingRequest && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              You already sent a <strong>{existingRequest.status}</strong>{" "}
              request for this item.{" "}
              <Link href="/dashboard" className="font-bold underline">
                View or chat in Dashboard →
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {isPerDayRent ? (
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-warm-tint)] p-4 space-y-3">
                <label className="block font-bold text-sm text-[var(--text-main)]">
                  Number of Days to Rent *
                </label>

                <div className="flex flex-wrap gap-2">
                  {[1, 3, 7].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setRentalDays(String(days))}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        parsedRentalDays === days
                          ? "bg-[var(--accent-primary)] text-white"
                          : "border border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-main)]"
                      }`}
                    >
                      {days} {days === 1 ? "day" : "days"}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={rentalDays}
                    onChange={(e) => setRentalDays(e.target.value)}
                    aria-label="Number of rental days"
                    className="w-24 rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2 text-xs font-bold text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>

                {perDayRate > 0 && (
                  <p className="text-sm font-extrabold text-[var(--text-accent)]">
                    Estimated Total: ₹{parsedRentalDays * perDayRate}{" "}
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      ({parsedRentalDays} × ₹{perDayRate}/day)
                    </span>
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="block font-bold mb-2">
                  {modeField.label}
                  {modeField.required ? " *" : " (optional)"}
                </label>

                <input
                  value={durationOrNote}
                  onChange={(e) => setDurationOrNote(e.target.value)}
                  required={modeField.required}
                  placeholder={modeField.placeholder}
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            )}

            {supportsBidding && (
              <div>
                <label className="block font-bold mb-2">
                  Custom Offer Note (optional)
                </label>

                <input
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="e.g. Can pay ₹150 + pick up today, or exchange note"
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            )}

            <div>
              <label className="block font-bold mb-2">
                Message to the owner *
              </label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                placeholder="Tell the owner when you can collect it or any questions..."
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)] resize-none"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={
                !user ||
                !listing ||
                isOwnListing ||
                isUnavailable ||
                Boolean(existingRequest) ||
                submitting
              }
              className="w-full bg-[var(--accent-secondary)] text-white py-4 rounded-xl font-black hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting
                ? "Sending..."
                : listing?.mode === "Sell"
                ? "Send Purchase Request"
                : listing?.mode === "Giveaway"
                ? "Request Giveaway"
                : "Send Request"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function RequestPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center p-6 text-[var(--text-main)] font-bold">
          Loading request details...
        </main>
      }
    >
      <RequestPageContent />
    </Suspense>
  );
}
