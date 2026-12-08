"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { getListings } from "@/lib/localListings";
import { saveRequest } from "@/lib/localRequests";

export default function RequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [itemName, setItemName] = useState("Selected item");
  const [duration, setDuration] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const requestedItem = searchParams.get("item");
    if (requestedItem) setItemName(requestedItem);

    const savedUser = localStorage.getItem("shareshelf-user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, [searchParams]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      alert("Please log in before sending a request.");
      router.push("/login");
      return;
    }

    setLoading(true);

    const listings = getListings();

    const listing = listings.find(
      (item: any) => item.name === itemName
    );

    // Try to identify the owner from the saved listing.
    // Get owner information safely from the listing
const listingData: any = listing;

const ownerId =
  listingData?.ownerId ||
  listingData?.userId ||
  listingData?.createdBy ||
  null;

const ownerName =
  listingData?.ownerName ||
  (typeof listingData?.owner === "string"
    ? listingData.owner
    : listingData?.owner?.name) ||
  "Listing owner";

const ownerEmail =
  listingData?.ownerEmail ||
  listingData?.email ||
  (typeof listingData?.owner === "object"
    ? listingData?.owner?.email
    : "") ||
  "";

    const request = {
      id: crypto.randomUUID(),
      itemName,
      listingId: listing?.id ? String(listing.id) : null,
      ownerId: ownerId ? String(ownerId) : null,
      ownerName:
        typeof ownerName === "string" ? ownerName : "Listing owner",
      ownerEmail:
        typeof ownerEmail === "string" ? ownerEmail : "",
      requesterId: String(user.id || user.email),
      requesterName: user.name || "Student",
      requesterEmail: user.email || "",
      duration,
      message,
      status: "Pending" as const,
      createdAt: new Date().toISOString(),
    };

    saveRequest(request);

    setLoading(false);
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
            You can check its status from your dashboard.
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
            Request an Item
          </h1>

          <div className="bg-[#F6E1E9] rounded-2xl p-5 mt-6">
            <p className="text-sm font-bold text-[#6D55A1]">
              ITEM YOU'RE REQUESTING
            </p>
            <h2 className="text-xl font-black text-[#542F62] mt-2">
              {itemName}
            </h2>
          </div>

          {user ? (
            <div className="mt-5 bg-[#F9E5D5] rounded-xl p-4 text-sm text-[#542F62]">
              Requesting as <strong>{user.name}</strong> ({user.email})
            </div>
          ) : (
            <div className="mt-5 bg-[#FCE9E8] rounded-xl p-4 text-sm text-[#542F62]">
              You're not logged in. Please log in to submit a request.
              <Link
                href="/login"
                className="block font-bold underline mt-2"
              >
                Log in here →
              </Link>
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

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#6D55A1] text-white py-4 rounded-xl font-black hover:bg-[#542F62] transition disabled:opacity-60"
            >
              {loading ? "Sending request..." : "Send Request"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}