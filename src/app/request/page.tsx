"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuthUser } from "@/lib/useAuthUser";
import { createItemRequest, fetchListingById } from "@/lib/marketplace";
import type { Listing } from "@/lib/types";
import ThemeSwitcher from "@/components/ThemeSwitcher";

function RequestPageContent() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuthUser();

  const listingIdParam = searchParams.get("listingId");
  const itemParam = searchParams.get("item");

  const [listing, setListing] = useState<Listing | null>(null);
  const [loadingListing, setLoadingListing] = useState(Boolean(listingIdParam));
  const [duration, setDuration] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!listingIdParam) return;
    let active = true;

    async function load() {
      try {
        const fetched = await fetchListingById(listingIdParam!);
        if (active) setListing(fetched);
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
    return () => {
      active = false;
    };
  }, [listingIdParam]);

  const itemName = listing?.name || itemParam || "Selected item";
  const supportsOffers = Boolean(listing?.bidding);
  const isUnavailable = listing?.status === "Unavailable";
  const isOwnListing = Boolean(user && listing && listing.ownerId === user.id);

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
      setError("This item is currently marked unavailable by the owner.");
      return;
    }

    if (!duration.trim() || !message.trim()) {
      setError("Please enter both duration and a message to the owner.");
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
        duration: duration.trim(),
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
            {supportsOffers ? "Request or Make an Offer" : "Request an Item"}
          </h1>

          <div className="bg-[var(--bg-soft-accent)] rounded-2xl p-5 mt-6">
            <p className="text-sm font-bold text-[var(--text-accent)]">
              ITEM YOU&apos;RE REQUESTING
            </p>
            <h2 className="text-xl font-black text-[var(--text-main)] mt-2">
              {loadingListing ? "Loading item..." : itemName}
            </h2>
            {listing ? (
              <p className="text-sm text-[var(--text-muted)] mt-1">
                Listed by <strong>{listing.ownerName}</strong> ({listing.mode} · {listing.price})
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
                You&apos;re not logged in. Please log in to submit a request.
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
              This is your own listing. You can manage incoming requests from your{" "}
              <Link href="/dashboard" className="font-bold underline">
                Dashboard
              </Link>
              .
            </div>
          )}

          {isUnavailable && (
            <div className="mt-5 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700 font-semibold">
              This item is currently marked unavailable by its owner.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="block font-bold mb-2">
                How long do you need it?
              </label>

              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
                placeholder="e.g. 3 days, one week, until Friday"
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            {supportsOffers && (
              <div className="rounded-2xl bg-[var(--bg-warm-tint)] border border-[var(--border-soft)] p-4">
                <label className="block font-bold text-[var(--text-main)] mb-2">
                  💬 Propose an Offer / Bid (optional)
                </label>

                <input
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="e.g. ₹40 total, or Exchange for Physics textbook"
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                />
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  The owner enabled offers on this item—suggest a price or swap!
                </p>
              </div>
            )}

            <div>
              <label className="block font-bold mb-2">
                Message to the owner
              </label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                placeholder="Tell the owner why you need this item or when you can collect it..."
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
              disabled={!user || !listing || isOwnListing || isUnavailable || submitting}
              className="w-full bg-[var(--accent-secondary)] text-white py-4 rounded-xl font-black hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting
                ? "Sending..."
                : supportsOffers
                ? "Send Request / Offer"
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
