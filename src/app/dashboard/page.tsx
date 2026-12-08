"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signOutUser, useAuthUser } from "@/lib/useAuthUser";
import {
  cancelItemRequest,
  fetchListings,
  fetchUserRequests,
  fetchWantedRequests,
  removeListing,
  removeWantedRequest,
  setWantedRequestStatus,
  updateItemRequestStatus,
  updateListing,
} from "@/lib/marketplace";
import type { ItemRequest, Listing, WantedRequest } from "@/lib/types";
import RequestChatPanel from "@/components/RequestChatPanel";

type DashboardTab =
  | "Overview"
  | "My Listings"
  | "Requests Received"
  | "My Requests"
  | "My Wanted"
  | "Profile";

const LISTING_CATEGORIES = [
  "Books",
  "Electronics",
  "Stationery",
  "Sports",
  "Fashion",
  "Hostel Essentials",
  "Tools & Equipment",
  "Other",
];

const LISTING_CONDITIONS = ["Brand New", "Like New", "Good", "Fair"];
const LISTING_MODES = ["Borrow", "Rent", "Sell", "Exchange", "Giveaway"];

export default function Dashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuthUser();

  const [listings, setListings] = useState<Listing[]>([]);
  const [requests, setRequests] = useState<ItemRequest[]>([]);
  const [wantedRequests, setWantedRequests] = useState<WantedRequest[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [actionError, setActionError] = useState("");
  const [activeTab, setActiveTab] = useState<DashboardTab>("Overview");
  const [openChatIds, setOpenChatIds] = useState<Record<string, boolean>>({});

  // Edit listing modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("Books");
  const [editCondition, setEditCondition] = useState("Good");
  const [editMode, setEditMode] = useState("Borrow");
  const [editPrice, setEditPrice] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editBidding, setEditBidding] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    const supabase = createClient();
    let active = true;

    async function loadAll() {
      try {
        const [allListings, myReqs, allWanted] = await Promise.all([
          fetchListings(),
          fetchUserRequests(),
          fetchWantedRequests(),
        ]);
        if (!active) return;
        setListings(allListings);
        setRequests(myReqs);
        setWantedRequests(allWanted);
      } catch (err) {
        if (active) {
          setActionError(
            err instanceof Error
              ? err.message
              : "Could not load dashboard data."
          );
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }

    void loadAll();

    const channel = supabase
      .channel(`dashboard:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => void loadAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        () => void loadAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wanted_requests" },
        () => void loadAll()
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user]);

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#FFF9F3] text-[#542F62] flex items-center justify-center p-6 font-bold">
        Loading your ShareShelf dashboard...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#FFF9F3] text-[#542F62] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-[#EADDE8] bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">🔐</div>
          <h1 className="mt-4 text-2xl font-extrabold">
            Log in to view your dashboard
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#765B83]">
            Sign in to manage your ShareShelf listings, incoming requests,
            in-app messages, and wanted posts.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="flex-1 rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#3E214B]"
            >
              Log In / Sign Up
            </Link>
            <Link
              href="/"
              className="flex-1 rounded-xl border border-[#D9C8DC] px-5 py-3 text-sm font-bold text-[#542F62] transition hover:bg-[#F5EDF5]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const myListings = listings.filter((item) => item.ownerId === user.id);
  const receivedRequests = requests.filter(
    (request) => request.ownerId === user.id
  );
  const myRequests = requests.filter(
    (request) => request.requesterId === user.id
  );
  const myWantedRequests = wantedRequests.filter(
    (request) => request.requesterId === user.id
  );

  const pendingReceived = receivedRequests.filter(
    (request) => request.status === "Pending"
  );
  const acceptedRequests = myRequests.filter(
    (request) => request.status === "Accepted"
  );
  const openWantedCount = myWantedRequests.filter(
    (request) => request.status === "Open"
  ).length;

  function toggleChat(requestId: string) {
    setOpenChatIds((prev) => ({
      ...prev,
      [requestId]: !prev[requestId],
    }));
  }

  async function handleStatusChange(
    request: ItemRequest,
    status: "Accepted" | "Rejected"
  ) {
    setActionError("");
    try {
      const matchedListing = listings.find((l) => l.id === request.listingId);
      const ownerContact =
        status === "Accepted"
          ? matchedListing?.contact || user?.email || ""
          : undefined;

      await updateItemRequestStatus(request.id, status, ownerContact);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === request.id
            ? { ...r, status, ownerContact: ownerContact ?? r.ownerContact }
            : r
        )
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update request."
      );
    }
  }

  async function handleCancelRequest(requestId: string) {
    setActionError("");
    try {
      await cancelItemRequest(requestId);
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to cancel request."
      );
    }
  }

  async function handleToggleAvailability(item: Listing) {
    const nextStatus =
      item.status === "Available" ? "Unavailable" : "Available";
    setActionError("");
    try {
      await updateListing(item.id, { status: nextStatus });
      setListings((prev) =>
        prev.map((l) => (l.id === item.id ? { ...l, status: nextStatus } : l))
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update availability."
      );
    }
  }

  async function handleDeleteListing(id: string) {
    setActionError("");
    try {
      await removeListing(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete listing."
      );
    }
  }

  async function handleLogout() {
    await signOutUser();
    router.push("/");
    router.refresh();
  }

  function openEditModal(item: Listing) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditCategory(item.category || "Other");
    setEditCondition(item.condition || "Good");
    setEditMode(item.mode || "Borrow");
    setEditPrice(item.price || "");
    setEditContact(item.contact || "");
    setEditDescription(item.description || "");
    setEditBidding(Boolean(item.bidding));
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;

    const updates = {
      name: editName.trim(),
      category: editCategory,
      condition: editCondition,
      mode: editMode,
      price: editPrice.trim() || "Price negotiable",
      contact: editContact.trim(),
      description: editDescription.trim(),
      bidding: editBidding,
    };

    setActionError("");
    try {
      await updateListing(editingId, updates);
      setListings((prev) =>
        prev.map((l) => (l.id === editingId ? { ...l, ...updates } : l))
      );
      setEditingId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to save listing changes."
      );
    }
  }

  async function handleToggleWanted(request: WantedRequest) {
    const nextStatus = request.status === "Open" ? "Fulfilled" : "Open";
    setActionError("");
    try {
      await setWantedRequestStatus(request.id, nextStatus);
      setWantedRequests((prev) =>
        prev.map((w) =>
          w.id === request.id ? { ...w, status: nextStatus } : w
        )
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update wanted status."
      );
    }
  }

  async function handleDeleteWanted(id: string) {
    setActionError("");
    try {
      await removeWantedRequest(id);
      setWantedRequests((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete wanted post."
      );
    }
  }

  const displayName = user.name || "ShareShelf Member";
  const firstName = displayName.split(" ")[0];

  const menuItems: { name: DashboardTab; icon: string }[] = [
    { name: "Overview", icon: "◈" },
    { name: "My Listings", icon: "▤" },
    { name: "Requests Received", icon: "↙" },
    { name: "My Requests", icon: "↗" },
    { name: "My Wanted", icon: "🔎" },
    { name: "Profile", icon: "◎" },
  ];

  function getStatusStyle(status: string) {
    if (status === "Accepted" || status === "Fulfilled") {
      return "bg-green-100 text-green-700";
    }

    if (status === "Rejected") {
      return "bg-red-100 text-red-700";
    }

    return "bg-amber-100 text-amber-800";
  }

  return (
    <main className="min-h-screen bg-[#FFF9F3] text-[#542F62]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#EADDE8] bg-[#FFF9F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🌷</span>
            <span className="text-xl font-extrabold tracking-tight">
              Share<span className="text-[#AF68A2]">Shelf</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="hidden text-sm font-semibold text-[#765B83] hover:text-[#542F62] sm:block"
            >
              Browse Items
            </Link>

            <div className="flex items-center gap-2 rounded-full bg-[#F2E7F1] px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#AF68A2] text-sm font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <span className="hidden text-sm font-semibold sm:block">
                {firstName}
              </span>
            </div>

            <button
              onClick={() => void handleLogout()}
              className="rounded-lg border border-[#D9C8DC] px-3 py-2 text-sm font-semibold transition hover:bg-[#F2E7F1]"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8A4E82]">
                Your Space
              </p>
              <h2 className="mt-2 text-xl font-extrabold">Dashboard</h2>
              <p className="mt-1 text-sm text-[#765B83]">
                Manage your ShareShelf activity
              </p>
            </div>

            <nav className="flex flex-wrap gap-2 lg:flex-col">
              {menuItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => setActiveTab(item.name)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition lg:w-full ${
                    activeTab === item.name
                      ? "bg-[#542F62] text-white shadow-md"
                      : "text-[#765B83] hover:bg-[#F5EDF5]"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.name}</span>

                  {item.name === "Requests Received" &&
                    pendingReceived.length > 0 && (
                      <span
                        className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                          activeTab === item.name
                            ? "bg-white text-[#542F62]"
                            : "bg-[#F3A09A] text-[#542F62]"
                        }`}
                      >
                        {pendingReceived.length}
                      </span>
                    )}

                  {item.name === "My Wanted" && openWantedCount > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                        activeTab === item.name
                          ? "bg-white text-[#542F62]"
                          : "bg-[#F3E4F2] text-[#542F62]"
                      }`}
                    >
                      {openWantedCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="mt-6 hidden rounded-xl bg-gradient-to-br from-[#F3E4F2] to-[#FBE7DF] p-4 lg:block">
              <p className="text-sm font-bold">Sharing is caring 💜</p>
              <p className="mt-1 text-xs leading-5 text-[#765B83]">
                Every item you share makes campus life a little easier for
                someone.
              </p>
              <Link
                href="/list"
                className="mt-3 inline-block text-xs font-bold underline underline-offset-4"
              >
                List something →
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Dashboard */}
        <section className="min-w-0 flex-1">
          {actionError && (
            <div className="mb-5 rounded-xl border border-[#E8B8B8] bg-[#FCE9E8] p-4 text-sm font-semibold text-[#8B2E3A]">
              {actionError}
            </div>
          )}

          {loadingData ? (
            <div className="h-64 rounded-3xl border border-[#EADDE8] bg-white animate-pulse" />
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "Overview" && (
                <div>
                  <div className="mb-7 rounded-3xl bg-gradient-to-r from-[#542F62] via-[#76518D] to-[#AF68A2] p-7 text-white shadow-lg sm:p-9">
                    <p className="text-sm font-medium text-white/80">
                      Welcome back,
                    </p>

                    <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
                      Hello, {firstName}! 👋
                    </h1>

                    <p className="mt-3 max-w-xl text-sm leading-6 text-white/90">
                      Here&apos;s what&apos;s happening with your ShareShelf
                      account. Requests and in-app chats sync live across
                      devices.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        href="/list"
                        className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#542F62] transition hover:bg-[#FFF3F9]"
                      >
                        + List an Item
                      </Link>

                      <Link
                        href="/"
                        className="rounded-xl border border-white/40 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                      >
                        Explore Items
                      </Link>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
                    {[
                      {
                        title: "My Listings",
                        value: myListings.length,
                        icon: "📦",
                        color: "bg-[#F3E4F2]",
                      },
                      {
                        title: "Requests Received",
                        value: receivedRequests.length,
                        icon: "📥",
                        color: "bg-[#FBE4DF]",
                      },
                      {
                        title: "Pending To Review",
                        value: pendingReceived.length,
                        icon: "⏳",
                        color: "bg-[#FFF0D9]",
                      },
                      {
                        title: "Accepted Sent",
                        value: acceptedRequests.length,
                        icon: "✅",
                        color: "bg-[#E8F5E9]",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.title}
                        className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm"
                      >
                        <div
                          className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-xl ${stat.color}`}
                        >
                          {stat.icon}
                        </div>

                        <p className="text-sm font-medium text-[#765B83]">
                          {stat.title}
                        </p>

                        <p className="mt-1 text-3xl font-extrabold">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Recent received requests */}
                  <div className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h2 className="text-lg font-extrabold">
                          Recent Requests
                        </h2>
                        <p className="mt-1 text-sm text-[#765B83]">
                          Requests for your listed items
                        </p>
                      </div>

                      <button
                        onClick={() => setActiveTab("Requests Received")}
                        className="text-sm font-bold text-[#8A4E82] hover:underline"
                      >
                        View all →
                      </button>
                    </div>

                    {receivedRequests.length === 0 ? (
                      <div className="rounded-xl bg-[#FFF9F3] p-8 text-center">
                        <div className="text-4xl">📬</div>
                        <p className="mt-3 font-bold">No requests yet</p>
                        <p className="mt-1 text-sm text-[#765B83]">
                          Requests for your items will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {receivedRequests.slice(0, 4).map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-[#F0E6F0] p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-bold">{request.itemName}</p>
                              <p className="mt-1 text-sm text-[#765B83]">
                                Requested by {request.requesterName}
                                {request.offerAmount
                                  ? ` · Offer: ${request.offerAmount}`
                                  : ""}
                              </p>
                            </div>

                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {request.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MY LISTINGS */}
              {activeTab === "My Listings" && (
                <div>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-extrabold">
                        My Listings 📦
                      </h1>
                      <p className="mt-2 text-sm text-[#765B83]">
                        Items you have posted on ShareShelf
                      </p>
                    </div>

                    <Link
                      href="/list"
                      className="rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white hover:bg-[#3E214B]"
                    >
                      + Add Listing
                    </Link>
                  </div>

                  {myListings.length === 0 ? (
                    <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                      <div className="text-5xl">📦</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        You haven&apos;t listed anything yet
                      </h2>
                      <p className="mt-2 text-sm text-[#765B83]">
                        Give your unused items a new life by listing them.
                      </p>
                      <Link
                        href="/list"
                        className="mt-5 inline-block rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white"
                      >
                        Create Your First Listing
                      </Link>
                    </div>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {myListings.map((item) => {
                        const isAvailable = item.status === "Available";
                        return (
                          <div
                            key={item.id}
                            className="overflow-hidden rounded-2xl border border-[#EADDE8] bg-white shadow-sm flex flex-col"
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-48 w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[#F3E4F2] to-[#FBE7DF] text-5xl">
                                📦
                              </div>
                            )}

                            <div className="p-5 flex-1 flex flex-col">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#542F62]">
                                  {item.category || "Other"}
                                </span>
                                <span className="rounded-full bg-[#FFF0D9] px-3 py-1 text-xs font-bold text-[#8A5A12]">
                                  {item.mode || "Share"}
                                </span>
                              </div>

                              <h3 className="mt-3 text-lg font-extrabold">
                                {item.name || "Untitled Item"}
                              </h3>

                              <p className="mt-1 text-sm font-bold text-[#8A4E82]">
                                {item.price || "Available"}
                                {item.bidding && " · Offers Open"}
                              </p>

                              {item.contact && (
                                <p className="mt-1 text-xs text-[#765B83]">
                                  Contact: {item.contact}
                                </p>
                              )}

                              <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E6F0]">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleAvailability(item)}
                                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                    isAvailable
                                      ? "bg-[#E8F5E9] text-green-700 hover:bg-green-200"
                                      : "bg-[#EFE7EF] text-[#542F62] hover:bg-[#E2D6E2]"
                                  }`}
                                >
                                  {isAvailable ? "● Available" : "○ Unavailable"}
                                </button>

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="rounded-lg border border-[#D9C8DC] bg-[#FFF9F3] px-3 py-1.5 text-xs font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteListing(item.id)}
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* REQUESTS RECEIVED */}
              {activeTab === "Requests Received" && (
                <div>
                  <div className="mb-6">
                    <h1 className="text-2xl font-extrabold">
                      Requests Received 📥
                    </h1>
                    <p className="mt-2 text-sm text-[#765B83]">
                      Manage requests and chat directly with interested
                      students.
                    </p>
                  </div>

                  {receivedRequests.length === 0 ? (
                    <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                      <div className="text-5xl">📬</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        Nothing here yet
                      </h2>
                      <p className="mt-2 text-sm text-[#765B83]">
                        When someone requests one of your items, you&apos;ll see
                        it here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {receivedRequests.map((request) => (
                        <div
                          key={request.id}
                          className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm sm:p-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#542F62]">
                                {request.itemName}
                              </span>

                              <h3 className="mt-3 text-lg font-extrabold">
                                {request.requesterName}
                              </h3>

                              <p className="mt-1 text-sm text-[#765B83]">
                                {request.requesterEmail}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {request.status}
                            </span>
                          </div>

                          {request.offerAmount && (
                            <div className="mt-4 rounded-xl bg-[#FFF0D9] p-3.5 text-sm font-bold text-[#8A5A12]">
                              💬 Proposed Offer: {request.offerAmount}
                            </div>
                          )}

                          <div className="mt-4 rounded-xl bg-[#FFF9F3] p-4">
                            <p className="text-sm font-semibold">
                              Requested duration
                            </p>
                            <p className="mt-1 text-sm text-[#765B83]">
                              {request.duration || "Not specified"}
                            </p>

                            {request.message && (
                              <>
                                <p className="mt-4 text-sm font-semibold">
                                  Message
                                </p>
                                <p className="mt-1 text-sm leading-6 text-[#765B83]">
                                  {request.message}
                                </p>
                              </>
                            )}
                          </div>

                          <div className="mt-5 flex flex-wrap gap-3">
                            {request.status === "Pending" && (
                              <>
                                <button
                                  onClick={() =>
                                    void handleStatusChange(request, "Accepted")
                                  }
                                  className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-green-700"
                                >
                                  ✓ Accept Request
                                </button>

                                <button
                                  onClick={() =>
                                    void handleStatusChange(request, "Rejected")
                                  }
                                  className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100"
                                >
                                  ✕ Reject
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleChat(request.id)}
                              className="rounded-xl border border-[#D9C8DC] bg-[#FFF9F3] px-4 py-2.5 text-sm font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                            >
                              {openChatIds[request.id]
                                ? "Hide Chat"
                                : "💬 Open Chat"}
                            </button>
                          </div>

                          {openChatIds[request.id] && (
                            <RequestChatPanel
                              requestId={request.id}
                              currentUser={user}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MY REQUESTS */}
              {activeTab === "My Requests" && (
                <div>
                  <div className="mb-6">
                    <h1 className="text-2xl font-extrabold">
                      My Requests 📨
                    </h1>
                    <p className="mt-2 text-sm text-[#765B83]">
                      Keep track of items you&apos;ve requested and message the
                      owner directly.
                    </p>
                  </div>

                  {myRequests.length === 0 ? (
                    <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                      <div className="text-5xl">💌</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        You haven&apos;t requested anything yet
                      </h2>
                      <p className="mt-2 text-sm text-[#765B83]">
                        Browse the shelf and request something you need.
                      </p>
                      <Link
                        href="/"
                        className="mt-5 inline-block rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white"
                      >
                        Explore Items
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myRequests.map((request) => (
                        <div
                          key={request.id}
                          className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-extrabold">
                                {request.itemName}
                              </h3>
                              <p className="mt-1 text-sm text-[#765B83]">
                                Requested from{" "}
                                {request.ownerName || "Listing owner"}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {request.status}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#765B83]">
                            <span>
                              <strong>Duration:</strong>{" "}
                              {request.duration || "Not specified"}
                            </span>

                            {request.offerAmount && (
                              <span>
                                <strong>Your Offer:</strong>{" "}
                                {request.offerAmount}
                              </span>
                            )}
                          </div>

                          {request.status === "Accepted" && (
                            <div className="mt-4 rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-800">
                              <p className="font-bold">
                                🎉 Your request has been accepted!
                              </p>
                              <p className="mt-2">
                                <strong>Owner Contact:</strong>{" "}
                                {request.ownerContact ||
                                  request.ownerEmail ||
                                  "Use in-app chat below"}
                              </p>
                              {request.ownerEmail && (
                                <a
                                  href={`mailto:${request.ownerEmail}?subject=${encodeURIComponent(
                                    `Pickup for ${request.itemName} on ShareShelf`
                                  )}`}
                                  className="mt-2 inline-block font-bold underline"
                                >
                                  Email {request.ownerName} ({request.ownerEmail}) →
                                </a>
                              )}
                            </div>
                          )}

                          {request.status === "Rejected" && (
                            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                              This request was declined.
                            </div>
                          )}

                          {request.status === "Pending" && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
                              <span>⏳ Waiting for the owner to respond.</span>
                              <button
                                type="button"
                                onClick={() => void handleCancelRequest(request.id)}
                                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-50"
                              >
                                Cancel Request
                              </button>
                            </div>
                          )}

                          <div className="mt-4">
                            <button
                              type="button"
                              onClick={() => toggleChat(request.id)}
                              className="rounded-xl border border-[#D9C8DC] bg-[#FFF9F3] px-4 py-2 text-xs font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                            >
                              {openChatIds[request.id]
                                ? "Hide Chat"
                                : "💬 Chat with Owner"}
                            </button>
                          </div>

                          {openChatIds[request.id] && (
                            <RequestChatPanel
                              requestId={request.id}
                              currentUser={user}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MY WANTED */}
              {activeTab === "My Wanted" && (
                <div>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-extrabold">
                        My Wanted Requests 🔎
                      </h1>
                      <p className="mt-2 text-sm text-[#765B83]">
                        Mark requests as fulfilled once you find what you
                        needed.
                      </p>
                    </div>

                    <Link
                      href="/wanted"
                      className="rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white hover:bg-[#3E214B]"
                    >
                      + Post Wanted Request
                    </Link>
                  </div>

                  {myWantedRequests.length === 0 ? (
                    <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                      <div className="text-5xl">🔎</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        No wanted requests posted yet
                      </h2>
                      <p className="mt-2 text-sm text-[#765B83]">
                        If an item isn&apos;t listed, ask the campus community
                        for it.
                      </p>
                      <Link
                        href="/wanted"
                        className="mt-5 inline-block rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white"
                      >
                        Post a Wanted Request
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myWantedRequests.map((request) => (
                        <div
                          key={request.id}
                          className="rounded-2xl border border-[#EADDE8] bg-white p-5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap gap-2">
                                <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#542F62]">
                                  {request.category}
                                </span>
                                <span className="rounded-full bg-[#FFF0D9] px-3 py-1 text-xs font-bold text-[#8A5A12]">
                                  {request.type}
                                </span>
                              </div>
                              <h3 className="mt-3 text-lg font-extrabold">
                                {request.itemName}
                              </h3>
                              <p className="mt-1 text-sm text-[#765B83]">
                                {request.description}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                                request.status
                              )}`}
                            >
                              {request.status}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E6F0] pt-4">
                            <span className="text-xs text-[#765B83]">
                              {request.deadline
                                ? `Needed by ${request.deadline}`
                                : "No deadline set"}
                            </span>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => void handleToggleWanted(request)}
                                className="rounded-lg border border-[#D9C8DC] bg-[#FFF9F3] px-3 py-1.5 text-xs font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                              >
                                {request.status === "Open"
                                  ? "✓ Mark Fulfilled"
                                  : "Reopen"}
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDeleteWanted(request.id)}
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* PROFILE */}
              {activeTab === "Profile" && (
                <div>
                  <div className="mb-6">
                    <h1 className="text-2xl font-extrabold">
                      My Profile 👤
                    </h1>
                    <p className="mt-2 text-sm text-[#765B83]">
                      Your ShareShelf account information.
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-[#EADDE8] bg-white shadow-sm">
                    <div className="bg-gradient-to-r from-[#542F62] to-[#AF68A2] p-8 text-white">
                      <div className="flex items-center gap-5">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-extrabold">
                          {displayName.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <h2 className="text-2xl font-extrabold">
                            {displayName}
                          </h2>
                          <p className="mt-1 text-sm text-white/85">
                            ShareShelf Member
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-5 p-6">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#8A4E82]">
                          Full Name
                        </p>
                        <p className="mt-2 font-semibold">
                          {user.name || "Not available"}
                        </p>
                      </div>

                      <div className="border-t border-[#F0E6F0] pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#8A4E82]">
                          Email Address
                        </p>
                        <p className="mt-2 font-semibold">
                          {user.email || "Not available"}
                        </p>
                      </div>

                      <div className="border-t border-[#F0E6F0] pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#8A4E82]">
                          Account Activity
                        </p>

                        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                          <div className="rounded-xl bg-[#F3E4F2] p-4">
                            <p className="text-sm text-[#542F62]">Listings</p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {myListings.length}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#FBE7DF] p-4">
                            <p className="text-sm text-[#8B2E3A]">
                              Requests Sent
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {myRequests.length}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#EDE8F7] p-4">
                            <p className="text-sm text-[#542F62]">
                              Requests Received
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {receivedRequests.length}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-[#F0E6F0] pt-5">
                        <button
                          onClick={() => void handleLogout()}
                          className="rounded-xl border border-[#D9C8DC] px-5 py-3 text-sm font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                        >
                          Log Out
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* EDIT LISTING MODAL */}
      {editingId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#542F62]/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingId(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[#EADDE8] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#542F62]">
                Edit Listing
              </h2>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-full bg-[#F3E4F2] px-3 py-1 text-sm font-bold text-[#542F62]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Item Name
                </label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#D9C6D8] px-3.5 py-2.5 text-sm outline-none focus:border-[#542F62]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C6D8] px-3 py-2.5 text-sm outline-none focus:border-[#542F62]"
                  >
                    {LISTING_CATEGORIES.map((cat) => (
                      <option key={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Condition
                  </label>
                  <select
                    value={editCondition}
                    onChange={(e) => setEditCondition(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C6D8] px-3 py-2.5 text-sm outline-none focus:border-[#542F62]"
                  >
                    {LISTING_CONDITIONS.map((cond) => (
                      <option key={cond}>{cond}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Sharing Type
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => setEditMode(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C6D8] px-3 py-2.5 text-sm outline-none focus:border-[#542F62]"
                  >
                    {LISTING_MODES.map((mode) => (
                      <option key={mode}>{mode}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Price Display
                  </label>
                  <input
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    placeholder="e.g. ₹20 / day or Free"
                    className="w-full rounded-xl border border-[#D9C6D8] px-3.5 py-2.5 text-sm outline-none focus:border-[#542F62]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Contact Information
                </label>
                <input
                  value={editContact}
                  onChange={(e) => setEditContact(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#D9C6D8] px-3.5 py-2.5 text-sm outline-none focus:border-[#542F62]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  required
                  className="w-full rounded-xl border border-[#D9C6D8] px-3.5 py-2.5 text-sm outline-none focus:border-[#542F62]"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl bg-[#F5EDF5] p-3 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editBidding}
                  onChange={(e) => setEditBidding(e.target.checked)}
                  className="accent-[#542F62]"
                />
                Enable offers / bidding
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="rounded-xl border border-[#D9C8DC] px-4 py-2.5 text-sm font-bold text-[#542F62]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#542F62] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#3E214B]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
