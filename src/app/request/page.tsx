"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCurrentUser } from "@/lib/localAuth";
import { LocalListing, useListings } from "@/lib/localListings";
import { saveRequest } from "@/lib/localRequests";
import { generateId } from "@/lib/localStoreSync";

function RequestPageContent() {
  const searchParams = useSearchParams();
  const user = useCurrentUser();
  const listings = useListings();

  const listingIdParam = searchParams.get("listingId");
  const itemParam = searchParams.get("item");
  const isSample = searchParams.get("sample") === "1";
  const sampleBidding = searchParams.get("bidding") === "1";

  let matchedListing: LocalListing | undefined;
  if (!isSample) {
    if (listingIdParam) {
      matchedListing = listings.find((item) => item.id === listingIdParam);
    }
    if (!matchedListing && itemParam) {
      matchedListing = listings.find((item) => item.name === itemParam);
    }
  }

  const itemName = matchedListing?.name || itemParam || "Selected item";
  const supportsOffers = matchedListing ? matchedListing.bidding : sampleBidding;
  const isUnavailable = matchedListing?.status === "Unavailable";

  const isOwnListing = Boolean(
    user &&
      matchedListing &&
      ((matchedListing.ownerId && matchedListing.ownerId === user.id) ||
        (matchedListing.ownerEmail &&
          matchedListing.ownerEmail.toLowerCase() ===
            user.email.toLowerCase()))
  );

  const [duration, setDuration] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in before sending a request.");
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

    saveRequest({
      id: generateId(),
      itemName,
      listingId: matchedListing ? matchedListing.id : null,
      ownerId: matchedListing ? matchedListing.ownerId : null,
      ownerName: matchedListing?.owner || "Demo Listing Owner",
      ownerEmail: matchedListing?.ownerEmail || "",
      ownerContact: matchedListing?.contact || "",
      requesterId: user.id || user.email,
      requesterName: user.name || "Student",
      requesterEmail: user.email || "",
      duration: duration.trim(),
      offerAmount: offerAmount.trim() || undefined,
      message: message.trim(),
      status: "Pending",
      createdAt: new Date().toISOString(),
    });

    setSuccess(true);
  }

  if (success) {
    return (
      <main className="min-h-screen bg-[#F9E5D5] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#FFF9F3] rounded-3xl border border-[#EBD5D9] shadow-xl p-10 text-center">
          <div className="text-6xl mb-5">🎉</div>

          <h1 className="text-3xl font-black text-[#542F62]">
            Request sent successfully!
          </h1>

          <p className="text-[#6D55A1] mt-4 leading-7">
            Your request for <strong>{itemName}</strong> has been saved.
            You can check its status and owner contact details once accepted
            from your dashboard.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/dashboard"
              className="flex-1 bg-[#6D55A1] text-white py-3 rounded-xl font-bold hover:bg-[#542F62] transition"
            >
              Go to Dashboard
            </Link>

            <Link
              href="/"
              className="flex-1 border border-[#D9C2D8] text-[#542F62] py-3 rounded-xl font-bold hover:bg-[#F6E1E9] transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F9E5D5] text-[#542F62] p-6">
      <div className="max-w-2xl mx-auto py-10">
        <Link
          href="/"
          className="text-[#6D55A1] font-bold hover:text-[#AF68A2]"
        >
          ← Back to ShareShelf
        </Link>

        <div className="bg-[#FFF9F3] border border-[#EBD5D9] rounded-3xl shadow-lg p-8 md:p-10 mt-6">
          <p className="text-xs font-black tracking-[0.2em] text-[#AF68A2]">
            CONNECT WITH YOUR CAMPUS
          </p>

          <h1 className="text-3xl font-black mt-3 text-[#542F62]">
            {supportsOffers ? "Request or Make an Offer" : "Request an Item"}
          </h1>

          <div className="bg-[#F6E1E9] rounded-2xl p-5 mt-6">
            <p className="text-sm font-bold text-[#6D55A1]">
              ITEM YOU&apos;RE REQUESTING
            </p>
            <h2 className="text-xl font-black text-[#542F62] mt-2">
              {itemName}
            </h2>
            {matchedListing ? (
              <p className="text-sm text-[#6D55A1] mt-1">
                Listed by <strong>{matchedListing.owner}</strong> ({matchedListing.mode} · {matchedListing.price})
              </p>
            ) : (
              <p className="text-xs text-[#765B83] mt-1">
                Sample showcase item — requests on sample items appear in your My Requests list.
              </p>
            )}
          </div>

          {user ? (
            <div className="mt-5 bg-[#F9E5D5] rounded-xl p-4 text-sm text-[#542F62]">
              Requesting as <strong>{user.name}</strong> ({user.email})
            </div>
          ) : (
            <div className="mt-5 bg-[#FCE9E8] rounded-xl p-4 text-sm text-[#542F62]">
              You&apos;re not logged in. Please log in to submit a request.
              <Link
                href="/login"
                className="block font-bold underline mt-2"
              >
                Log in here →
              </Link>
            </div>
          )}

          {isOwnListing && (
            <div className="mt-5 bg-[#FFF0D9] border border-[#E8CFA0] rounded-xl p-4 text-sm text-[#542F62]">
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
                className="w-full rounded-xl border border-[#D9C2D8] bg-white px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
              />
            </div>

            {supportsOffers && (
              <div className="rounded-2xl bg-[#FFF0D9]/60 border border-[#E8CFA0] p-4">
                <label className="block font-bold text-[#542F62] mb-2">
                  💬 Propose an Offer / Bid (optional)
                </label>

                <input
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="e.g. ₹40 total, or Exchange for Physics textbook"
                  className="w-full rounded-xl border border-[#D9C2D8] bg-white px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
                />
                <p className="mt-2 text-xs text-[#765B83]">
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
                className="w-full rounded-xl border border-[#D9C2D8] bg-white px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2] resize-none"
              />
            </div>

            {error && (
              <div className="bg-[#FCE9E8] border border-[#E8B8B8] text-[#8B2E3A] rounded-xl p-3 text-sm font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!user || isOwnListing || isUnavailable}
              className="w-full bg-[#6D55A1] text-white py-4 rounded-xl font-black hover:bg-[#542F62] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {supportsOffers ? "Send Request / Offer" : "Send Request"}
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
        <main className="min-h-screen bg-[#F9E5D5] flex items-center justify-center p-6 text-[#542F62] font-bold">
          Loading request details...
        </main>
      }
    >
      <RequestPageContent />
    </Suspense>
  );
}
