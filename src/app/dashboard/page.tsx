"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signOutUser, useAuthUser } from "@/lib/useAuthUser";
import { getListingFallbackImage } from "@/lib/categoryVisuals";
import {
  acceptItemRequest,
  acceptWinningBid,
  clearWantedThreadMessages,
  confirmListingSold,
  deleteItemRequest,
  fetchAllBids,
  fetchListings,
  fetchUserRequests,
  fetchWantedMessagesForUser,
  fetchWantedRequests,
  formatRemainingHold,
  getListingLifecycle,
  getUnavailableLabel,
  getUniqueBidderBids,
  rejectItemRequest,
  removeListing,
  removeWantedRequest,
  reopenListing,
  reverseAcceptedRequest,
  setWantedRequestStatus,
  updateListing,
} from "@/lib/marketplace";
import type {
  ItemRequest,
  Listing,
  ListingBid,
  WantedMessage,
  WantedRequest,
} from "@/lib/types";
import RequestChatPanel from "@/components/RequestChatPanel";
import WantedChatPanel from "@/components/WantedChatPanel";
import NotificationBell from "@/components/NotificationBell";
import { markNotificationKeysRead } from "@/lib/notifications";
import ThemeSwitcher from "@/components/ThemeSwitcher";

type DashboardTab =
  | "Overview"
  | "My Listings"
  | "Requests Received"
  | "My Requests"
  | "My Wanted"
  | "Profile";

const VALID_TABS: DashboardTab[] = [
  "Overview",
  "My Listings",
  "Requests Received",
  "My Requests",
  "My Wanted",
  "Profile",
];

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

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuthUser();

  const searchKey = searchParams.toString();
  const paramTab = searchParams.get("tab") as DashboardTab | null;
  const paramRequestId = searchParams.get("requestId");
  const paramWantedId = searchParams.get("wantedId");
  const paramHelperId = searchParams.get("helperId");
  const paramWantedItem = searchParams.get("wantedItem");
  const paramOpenChat = searchParams.get("chat") === "1";

  const [listings, setListings] = useState<Listing[]>([]);
  const [bids, setBids] = useState<ListingBid[]>([]);
  const [requests, setRequests] = useState<ItemRequest[]>([]);
  const [wantedRequests, setWantedRequests] = useState<WantedRequest[]>([]);
  const [wantedMessages, setWantedMessages] = useState<WantedMessage[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [tabSelection, setTabSelection] = useState<{
    key: string;
    tab: DashboardTab;
  } | null>(null);
  const [openChatIds, setOpenChatIds] = useState<Record<string, boolean>>({});

  const activeTab: DashboardTab =
    tabSelection && tabSelection.key === searchKey
      ? tabSelection.tab
      : paramTab && VALID_TABS.includes(paramTab)
      ? paramTab
      : "Overview";

  function setActiveTab(tab: DashboardTab) {
    setTabSelection({ key: searchKey, tab });
  }

  // Edit listing modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("Books");
  const [editCondition, setEditCondition] = useState("Good");
  const [editMode, setEditMode] = useState("Borrow");
  const [editPrice, setEditPrice] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editQuantity, setEditQuantity] = useState("1");
  const [editBidding, setEditBidding] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    const supabase = createClient();
    let active = true;

    async function loadAll() {
      try {
        const [allListings, allBids, myReqs, allWanted, allWantedMsgs] =
          await Promise.all([
            fetchListings(),
            fetchAllBids(),
            fetchUserRequests(),
            fetchWantedRequests(),
            fetchWantedMessagesForUser(),
          ]);
        if (!active) return;
        setListings(allListings);
        setBids(allBids);
        setRequests(myReqs);
        setWantedRequests(allWanted);
        setWantedMessages(allWantedMsgs);
        if (paramRequestId && !paramOpenChat && user) {
          markNotificationKeysRead(user.id, [
            `req:${paramRequestId}:Pending`,
            `req:${paramRequestId}:Accepted`,
            `req:${paramRequestId}:Rejected`,
          ]);
        }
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
        { event: "*", schema: "public", table: "bids" },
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wanted_messages" },
        () => void loadAll()
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user, paramRequestId, paramOpenChat]);

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[var(--bg-page-alt)] text-[var(--text-main)] flex items-center justify-center p-6 font-bold">
        Loading your ShareShelf dashboard...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[var(--bg-page-alt)] text-[var(--text-main)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
          <div className="text-5xl">🔐</div>
          <h1 className="mt-4 text-2xl font-extrabold">
            Log in to view your dashboard
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            Sign in to manage your ShareShelf listings, incoming requests,
            in-app messages, and wanted posts.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="flex-1 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
            >
              Log In / Sign Up
            </Link>
            <Link
              href="/"
              className="flex-1 rounded-xl border border-[var(--border-input)] px-5 py-3 text-sm font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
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

  function getRequestPastReason(request: ItemRequest): string | null {
    const matchedListing = listings.find((l) => l.id === request.listingId);
    if (!matchedListing) {
      return "Listing Deleted";
    }
    const lifecycle = getListingLifecycle(matchedListing);
    if (lifecycle.effectiveStatus === "Unavailable") {
      return `Listing ${getUnavailableLabel(matchedListing.mode)}`;
    }
    if (request.status === "Rejected") {
      return "Declined";
    }
    return null;
  }

  const activeReceivedRequests = receivedRequests.filter(
    (request) => !getRequestPastReason(request)
  );
  const pastReceivedRequests = receivedRequests.filter((request) =>
    Boolean(getRequestPastReason(request))
  );

  const activeMyRequests = myRequests.filter(
    (request) => !getRequestPastReason(request)
  );
  const pastMyRequests = myRequests.filter((request) =>
    Boolean(getRequestPastReason(request))
  );

  type WantedThread = {
    threadKey: string;
    wantedId: string | null;
    wantedItemName: string;
    posterId: string;
    posterName: string;
    helperId: string;
    helperName: string;
    lastMessage: WantedMessage;
  };

  const wantedThreadMap = new Map<string, WantedThread>();
  for (const msg of wantedMessages) {
    const threadKey = getWantedThreadKey({
      wantedId: msg.wantedId,
      posterId: msg.posterId,
      helperId: msg.helperId,
      wantedItemName: msg.wantedItemName,
    });
    wantedThreadMap.set(threadKey, {
      threadKey,
      wantedId: msg.wantedId,
      wantedItemName: msg.wantedItemName,
      posterId: msg.posterId,
      posterName: msg.posterName,
      helperId: msg.helperId,
      helperName: msg.helperName,
      lastMessage: msg,
    });
  }
  const allWantedThreads = Array.from(wantedThreadMap.values());

  const activeMyWantedRequests = myWantedRequests.filter(
    (request) => request.status === "Open"
  );
  const pastMyWantedRequests = myWantedRequests.filter(
    (request) => request.status === "Fulfilled"
  );
  const deletedWantedPosterThreads = allWantedThreads.filter(
    (t) =>
      t.posterId === user.id &&
      (!t.wantedId || !wantedRequests.some((w) => w.id === t.wantedId))
  );

  const helperWantedThreads = allWantedThreads.filter(
    (t) => t.helperId === user.id
  );
  const activeHelperWantedThreads = helperWantedThreads.filter((t) => {
    const parent = wantedRequests.find((w) => w.id === t.wantedId);
    return Boolean(parent && parent.status === "Open");
  });
  const pastHelperWantedThreads = helperWantedThreads.filter((t) => {
    const parent = wantedRequests.find((w) => w.id === t.wantedId);
    return !parent || parent.status === "Fulfilled";
  });

  const pendingReceived = activeReceivedRequests.filter(
    (request) => request.status === "Pending"
  );
  const acceptedRequests = myRequests.filter(
    (request) => request.status === "Accepted"
  );
  const openWantedCount = activeMyWantedRequests.length;

  function isChatOpen(requestId: string) {
    if (Object.prototype.hasOwnProperty.call(openChatIds, requestId)) {
      return openChatIds[requestId];
    }
    return Boolean(paramOpenChat && paramRequestId === requestId);
  }

  function toggleChat(requestId: string) {
    setOpenChatIds((prev) => {
      const current = Object.prototype.hasOwnProperty.call(prev, requestId)
        ? prev[requestId]
        : Boolean(paramOpenChat && paramRequestId === requestId);
      return {
        ...prev,
        [requestId]: !current,
      };
    });
  }

  async function handleStatusChange(
    request: ItemRequest,
    status: "Accepted" | "Rejected"
  ) {
    setActionError("");
    setActionNotice("");
    if (user) {
      markNotificationKeysRead(user.id, [`req:${request.id}:Pending`]);
    }
    try {
      if (status === "Accepted") {
        const matchedListing = listings.find((l) => l.id === request.listingId);
        const ownerContact = matchedListing?.contact || user?.email || "";
        const reservedAt = await acceptItemRequest(request, ownerContact);

        setRequests((prev) =>
          prev.map((r) =>
            r.id === request.id
              ? {
                  ...r,
                  status: "Accepted",
                  ownerContact,
                  acceptedAt: reservedAt,
                }
              : r
          )
        );

        if (request.listingId) {
          setListings((prev) =>
            prev.map((l) =>
              l.id === request.listingId
                ? { ...l, status: "Reserved", reservedAt, soldAt: null }
                : l
            )
          );
        }
        setActionNotice(
          `Accepted ${request.requesterName}'s request! Item is on a 24-hour hold (backup requests stay open so you can reverse anytime within 24h).`
        );
      } else {
        await rejectItemRequest(request.id);
        setRequests((prev) =>
          prev.map((r) =>
            r.id === request.id ? { ...r, status: "Rejected" } : r
          )
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update request."
      );
    }
  }

  async function handleReverseAcceptance(request: ItemRequest) {
    setActionError("");
    setActionNotice("");
    try {
      await reverseAcceptedRequest(request);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === request.id
            ? {
                ...r,
                status: "Pending",
                ownerContact: null,
                acceptedAt: null,
              }
            : r
        )
      );
      if (request.listingId) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === request.listingId
              ? { ...l, status: "Available", reservedAt: null, soldAt: null }
              : l
          )
        );
      }
      setActionNotice(
        `Reversed acceptance for ${request.requesterName}. The listing is Available again and you can now accept any other request.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to reverse acceptance."
      );
    }
  }

  async function handleConfirmSold(listing: Listing) {
    setActionError("");
    setActionNotice("");
    try {
      const { soldAt, remainingQuantity } = await confirmListingSold(
        listing.id,
        listing.quantity
      );
      if (remainingQuantity > 0) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id
              ? {
                  ...l,
                  quantity: remainingQuantity,
                  status: "Available",
                  reservedAt: null,
                  soldAt: null,
                }
              : l
          )
        );
        setActionNotice(
          `Confirmed handover for 1 unit of "${listing.name}". ${remainingQuantity} unit${remainingQuantity === 1 ? "" : "s"} still available.`
        );
      } else {
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id ? { ...l, status: "Unavailable", soldAt } : l
          )
        );
        setRequests((prev) =>
          prev.map((r) =>
            r.listingId === listing.id && r.status === "Pending"
              ? { ...r, status: "Rejected" }
              : r
          )
        );
        const label = getUnavailableLabel(listing.mode);
        setActionNotice(
          `"${listing.name}" is now confirmed ${label}. It will stay visible on the homepage for a few minutes and then hide automatically.`
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to confirm handover."
      );
    }
  }

  async function handleAcceptTopBid(item: Listing, topBid: ListingBid) {
    setActionError("");
    setActionNotice("");
    try {
      const ownerContact = item.contact || user?.email || "";
      const { request: createdRequest, reservedAt } = await acceptWinningBid(
        item,
        topBid,
        ownerContact
      );

      setRequests((prev) => [createdRequest, ...prev]);
      setListings((prev) =>
        prev.map((l) =>
          l.id === item.id
            ? { ...l, status: "Reserved", reservedAt, soldAt: null }
            : l
        )
      );
      setActionNotice(
        `Accepted winning bid of ₹${topBid.amount} from ${topBid.bidderName}! Item is on a 24h hold—confirm handover when completed, or reverse anytime within 24h.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to accept winning bid."
      );
    }
  }

  function getWantedThreadKey(params: {
    wantedId: string | null;
    posterId: string;
    helperId: string;
    wantedItemName: string;
  }) {
    return `wanted:${params.wantedId || "deleted"}:${params.posterId}:${
      params.helperId
    }:${params.wantedItemName}`;
  }

  function isWantedThreadOpen(threadKey: string, wantedId: string | null, helperId: string, itemName: string) {
    if (Object.prototype.hasOwnProperty.call(openChatIds, threadKey)) {
      return openChatIds[threadKey];
    }
    const matchesParamId =
      paramWantedId !== null &&
      ((paramWantedId === "" && wantedId === null && paramWantedItem === itemName) ||
        paramWantedId === wantedId);
    return Boolean(paramOpenChat && matchesParamId && (!paramHelperId || paramHelperId === helperId));
  }

  function toggleWantedThread(threadKey: string, currentlyOpen: boolean) {
    setOpenChatIds((prev) => ({
      ...prev,
      [threadKey]: !currentlyOpen,
    }));
  }

  async function handleDeleteRequest(requestId: string) {
    setActionError("");
    try {
      await deleteItemRequest(requestId);
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      setActionNotice("Request and chat deleted.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete request."
      );
    }
  }

  async function handleToggleAvailability(item: Listing) {
    const lifecycle = getListingLifecycle(item);
    setActionError("");
    setActionNotice("");
    try {
      if (lifecycle.effectiveStatus === "Available") {
        const { soldAt, remainingQuantity } = await confirmListingSold(
          item.id,
          item.quantity
        );
        setListings((prev) =>
          prev.map((l) =>
            l.id === item.id
              ? remainingQuantity > 0
                ? { ...l, quantity: remainingQuantity, status: "Available", reservedAt: null, soldAt: null }
                : { ...l, status: "Unavailable", soldAt }
              : l
          )
        );
      } else {
        await reopenListing(item.id);
        setListings((prev) =>
          prev.map((l) =>
            l.id === item.id
              ? { ...l, status: "Available", reservedAt: null, soldAt: null }
              : l
          )
        );
      }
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
      setRequests((prev) =>
        prev.map((r) => (r.listingId === id ? { ...r, listingId: null } : r))
      );
      setActionNotice(
        "Listing deleted. Related requests & chats moved to Past Requests."
      );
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
    setEditQuantity(String(item.quantity || 1));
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
      quantity: Math.max(1, Math.floor(Number(editQuantity) || 1)),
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
      setWantedMessages((prev) =>
        prev.map((m) => (m.wantedId === id ? { ...m, wantedId: null } : m))
      );
      setActionNotice(
        "Wanted post deleted. Any existing chats moved to Past Wanted & Chats."
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete wanted post."
      );
    }
  }

  async function handleDeleteWantedThread(thread: {
    wantedId: string | null;
    posterId: string;
    helperId: string;
    wantedItemName: string;
  }) {
    setActionError("");
    try {
      await clearWantedThreadMessages(thread);
      setWantedMessages((prev) =>
        prev.filter(
          (m) =>
            !(
              m.posterId === thread.posterId &&
              m.helperId === thread.helperId &&
              (thread.wantedId
                ? m.wantedId === thread.wantedId
                : m.wantedId === null &&
                  m.wantedItemName === thread.wantedItemName)
            )
        )
      );
      setActionNotice("Wanted chat deleted.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete wanted chat."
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
    <main className="min-h-screen bg-[var(--bg-page-alt)] text-[var(--text-main)] transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🌷</span>
            <span className="text-xl font-extrabold tracking-tight">
              Share<span className="text-[var(--accent-highlight)]">Shelf</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <Link
              href="/"
              className="hidden text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] sm:block"
            >
              Browse Items
            </Link>

            <NotificationBell user={user} />

            <ThemeSwitcher />

            <div className="flex items-center gap-2 rounded-full bg-[var(--bg-soft)] px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-highlight)] text-sm font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <span className="hidden text-sm font-semibold sm:block">
                {firstName}
              </span>
            </div>

            <button
              onClick={() => void handleLogout()}
              className="rounded-lg border border-[var(--border-input)] px-3 py-2 text-sm font-semibold transition hover:bg-[var(--bg-soft)]"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--text-accent)]">
                Your Space
              </p>
              <h2 className="mt-2 text-xl font-extrabold">Dashboard</h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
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
                      ? "bg-[var(--accent-primary)] text-white shadow-md"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-soft)]"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.name}</span>

                  {item.name === "Requests Received" &&
                    pendingReceived.length > 0 && (
                      <span
                        className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                          activeTab === item.name
                            ? "bg-white text-[var(--accent-primary)]"
                            : "bg-[var(--accent-coral)] text-white"
                        }`}
                      >
                        {pendingReceived.length}
                      </span>
                    )}

                  {item.name === "My Wanted" && openWantedCount > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                        activeTab === item.name
                          ? "bg-white text-[var(--accent-primary)]"
                          : "bg-[var(--bg-soft)] text-[var(--text-main)]"
                      }`}
                    >
                      {openWantedCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div
              className="mt-6 hidden rounded-xl p-4 lg:block"
              style={{ background: "var(--sidebar-card-gradient)" }}
            >
              <p className="text-sm font-bold">Sharing is caring 💜</p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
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
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {actionError}
            </div>
          )}

          {actionNotice && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800">
              {actionNotice}
            </div>
          )}

          {loadingData ? (
            <div className="h-64 rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-card)] animate-pulse" />
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "Overview" && (
                <div>
                  <div
                    className="mb-7 rounded-3xl p-7 text-white shadow-lg sm:p-9"
                    style={{ background: "var(--dashboard-gradient)" }}
                  >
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
                        className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 transition hover:opacity-90"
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
                      },
                      {
                        title: "Requests Received",
                        value: receivedRequests.length,
                        icon: "📥",
                      },
                      {
                        title: "Pending To Review",
                        value: pendingReceived.length,
                        icon: "⏳",
                      },
                      {
                        title: "Accepted Sent",
                        value: acceptedRequests.length,
                        icon: "✅",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.title}
                        className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-5 shadow-sm"
                      >
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-soft)] text-xl">
                          {stat.icon}
                        </div>

                        <p className="text-sm font-medium text-[var(--text-muted)]">
                          {stat.title}
                        </p>

                        <p className="mt-1 text-3xl font-extrabold">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Recent received requests */}
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-5 shadow-sm sm:p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h2 className="text-lg font-extrabold">
                          Recent Requests
                        </h2>
                        <p className="mt-1 text-sm text-[var(--text-muted)]">
                          Requests for your listed items
                        </p>
                      </div>

                      <button
                        onClick={() => setActiveTab("Requests Received")}
                        className="text-sm font-bold text-[var(--text-accent)] hover:underline"
                      >
                        View all →
                      </button>
                    </div>

                    {receivedRequests.length === 0 ? (
                      <div className="rounded-xl bg-[var(--bg-page-alt)] p-8 text-center">
                        <div className="text-4xl">📬</div>
                        <p className="mt-3 font-bold">No requests yet</p>
                        <p className="mt-1 text-sm text-[var(--text-muted)]">
                          Requests for your items will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {receivedRequests.slice(0, 4).map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-soft)] p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-bold">{request.itemName}</p>
                              <p className="mt-1 text-sm text-[var(--text-muted)]">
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
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        Items you have posted on ShareShelf
                      </p>
                    </div>

                    <Link
                      href="/list"
                      className="rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-white hover:opacity-90"
                    >
                      + Add Listing
                    </Link>
                  </div>

                  {myListings.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
                      <div className="text-5xl">📦</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        You haven&apos;t listed anything yet
                      </h2>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        Give your unused items a new life by listing them.
                      </p>
                      <Link
                        href="/list"
                        className="mt-5 inline-block rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white"
                      >
                        Create Your First Listing
                      </Link>
                    </div>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {myListings.map((item) => {
                        const lifecycle = getListingLifecycle(item);
                        const isAvailable =
                          lifecycle.effectiveStatus === "Available";
                        const isReserved =
                          lifecycle.effectiveStatus === "Reserved";
                        const itemBids = getUniqueBidderBids(
                          bids.filter((b) => b.listingId === item.id)
                        );
                        const topBid = itemBids[0];
                        const hasAccepted = requests.some(
                          (r) =>
                            r.listingId === item.id && r.status === "Accepted"
                        );
                        const unavailableText = getUnavailableLabel(item.mode);

                        return (
                          <div
                            key={item.id}
                            className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] shadow-sm flex flex-col"
                          >
                            <img
                              src={item.imageUrl || getListingFallbackImage(item.category)}
                              alt={item.name}
                              className="h-48 w-full object-cover"
                            />

                            <div className="p-5 flex-1 flex flex-col">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-xs font-bold text-[var(--text-main)]">
                                  {item.category || "Other"}
                                </span>
                                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                                  {item.mode || "Share"}
                                </span>
                              </div>

                              <h3 className="mt-3 text-lg font-extrabold">
                                {item.name || "Untitled Item"}
                              </h3>

                              <p className="mt-1 text-sm font-bold text-[var(--text-accent)]">
                                {item.price || "Available"}
                                {item.quantity > 1 && ` · Qty: ${item.quantity}`}
                                {item.bidding && " · Auction Open"}
                              </p>

                              {item.bidding && topBid && (
                                <div className="mt-2 rounded-xl bg-[var(--bg-warm-tint)] p-2.5 text-xs text-[var(--text-main)]">
                                  <p className="font-bold">
                                    🏆 Top Bid: ₹{topBid.amount} by{" "}
                                    {topBid.bidderName} ({itemBids.length}{" "}
                                    {itemBids.length === 1 ? "bidder" : "bidders"})
                                  </p>
                                  {isAvailable && !hasAccepted && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleAcceptTopBid(item, topBid)
                                      }
                                      className="mt-2 w-full rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-green-700"
                                    >
                                      ✓ Accept Winning Bid (₹{topBid.amount})
                                    </button>
                                  )}
                                </div>
                              )}

                              {isReserved && (
                                <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                                  <p className="font-bold">
                                    ⏳ 24h Hold ({formatRemainingHold(lifecycle.remainingHoldMs)})
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => void handleConfirmSold(item)}
                                    className="mt-2 w-full rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-green-700"
                                  >
                                    ✓ Confirm Handover / Mark {unavailableText}
                                  </button>
                                </div>
                              )}

                              {item.contact && (
                                <p className="mt-2 text-xs text-[var(--text-muted)]">
                                  Contact: {item.contact}
                                </p>
                              )}

                              <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)]">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleAvailability(item)}
                                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                    isAvailable
                                      ? "bg-green-100 text-green-700 hover:bg-green-200"
                                      : isReserved
                                      ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                                      : "bg-[var(--bg-soft)] text-[var(--text-main)] hover:opacity-80"
                                  }`}
                                >
                                  {isAvailable
                                    ? "● Available"
                                    : isReserved
                                    ? "⏳ Reserved"
                                    : `○ ${unavailableText}`}
                                </button>

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-page-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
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
                    <p className="mt-2 text-sm text-[var(--text-muted)]">
                      Manage requests and chat directly with interested
                      students.
                    </p>
                  </div>

                  {receivedRequests.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
                      <div className="text-5xl">📬</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        Nothing here yet
                      </h2>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        When someone requests one of your items, you&apos;ll see
                        it here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {(() => {
                        const renderReceivedCard = (
                          request: ItemRequest,
                          pastReason: string | null
                        ) => {
                          const matchedListing = listings.find(
                            (l) => l.id === request.listingId
                          );
                          const lifecycle = matchedListing
                            ? getListingLifecycle(matchedListing)
                            : null;
                          const listingAlreadyAccepted = Boolean(
                            request.listingId &&
                              requests.filter(
                                (r) =>
                                  r.listingId === request.listingId &&
                                  r.status === "Accepted" &&
                                  r.id !== request.id
                              ).length >= (matchedListing?.quantity ?? 1)
                          );
                          const detailLabel =
                            matchedListing?.mode === "Sell"
                              ? "Pickup / payment note"
                              : matchedListing?.mode === "Giveaway"
                              ? "Preferred pickup time"
                              : matchedListing?.mode === "Exchange"
                              ? "Exchange item offered"
                              : "Requested duration";
                          const unavailableLabel = getUnavailableLabel(
                            matchedListing?.mode || "Borrow"
                          );
                          const isHighlighted = paramRequestId === request.id;

                          return (
                            <div
                              key={request.id}
                              id={`request-${request.id}`}
                              className={`rounded-2xl border bg-[var(--bg-card)] p-5 shadow-sm sm:p-6 transition ${
                                isHighlighted
                                  ? "border-[var(--accent-highlight)] ring-2 ring-[var(--accent-highlight)]/40"
                                  : "border-[var(--border-soft)]"
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-xs font-bold text-[var(--text-main)]">
                                      {request.itemName}
                                    </span>
                                    {pastReason && (
                                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                                        {pastReason}
                                      </span>
                                    )}
                                  </div>

                                  <h3 className="mt-3 text-lg font-extrabold">
                                    {request.requesterName}
                                  </h3>

                                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                                    {request.requesterEmail}
                                  </p>
                                </div>

                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                                    request.status
                                  )}`}
                                >
                                  {request.status === "Accepted" &&
                                  lifecycle?.canReverse
                                    ? `Accepted (${formatRemainingHold(
                                        lifecycle.remainingHoldMs
                                      )})`
                                    : request.status}
                                </span>
                              </div>

                              {request.offerAmount && (
                                <div className="mt-4 rounded-xl bg-amber-100 p-3.5 text-sm font-bold text-amber-900">
                                  💬 {request.offerAmount}
                                </div>
                              )}

                              <div className="mt-4 rounded-xl bg-[var(--bg-page-alt)] p-4">
                                <p className="text-sm font-semibold">
                                  {detailLabel}
                                </p>
                                <p className="mt-1 text-sm text-[var(--text-muted)]">
                                  {request.duration || "Not specified"}
                                </p>

                                {request.message && (
                                  <>
                                    <p className="mt-4 text-sm font-semibold">
                                      Message
                                    </p>
                                    <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">
                                      {request.message}
                                    </p>
                                  </>
                                )}
                              </div>

                              {!pastReason &&
                                request.status === "Pending" &&
                                listingAlreadyAccepted && (
                                  <p className="mt-3 text-xs font-semibold text-amber-800">
                                    ⏳ Held as backup — you currently accepted
                                    another student. Reverse that acceptance to
                                    accept this request instead.
                                  </p>
                                )}

                              {!pastReason &&
                                request.status === "Accepted" &&
                                matchedListing &&
                                lifecycle?.canReverse && (
                                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                                    <p className="font-bold">
                                      ⏳ 24-Hour Reservation Hold (
                                      {formatRemainingHold(
                                        lifecycle.remainingHoldMs
                                      )}
                                      )
                                    </p>
                                    <p className="mt-1">
                                      Other requests remain open as backups until
                                      you confirm handover or 24 hours pass.
                                    </p>
                                  </div>
                                )}

                              <div className="mt-5 flex flex-wrap gap-3">
                                {!pastReason && request.status === "Pending" && (
                                  <>
                                    <button
                                      disabled={listingAlreadyAccepted}
                                      onClick={() =>
                                        void handleStatusChange(
                                          request,
                                          "Accepted"
                                        )
                                      }
                                      className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                      ✓ Accept Request
                                    </button>

                                    <button
                                      onClick={() =>
                                        void handleStatusChange(
                                          request,
                                          "Rejected"
                                        )
                                      }
                                      className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100"
                                    >
                                      ✕ Reject
                                    </button>
                                  </>
                                )}

                                {!pastReason &&
                                  request.status === "Accepted" &&
                                  matchedListing &&
                                  lifecycle?.canReverse && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleConfirmSold(matchedListing)
                                        }
                                        className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-700"
                                      >
                                        ✓ Confirm Handover / Mark{" "}
                                        {unavailableLabel}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleReverseAcceptance(request)
                                        }
                                        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 transition hover:bg-amber-100"
                                      >
                                        ↩ Reverse Acceptance
                                      </button>
                                    </>
                                  )}

                                <button
                                  type="button"
                                  onClick={() => toggleChat(request.id)}
                                  className="rounded-xl border border-[var(--border-input)] bg-[var(--bg-page-alt)] px-4 py-2.5 text-sm font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                                >
                                  {isChatOpen(request.id)
                                    ? "Hide Chat"
                                    : "💬 Open Chat"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteRequest(request.id)
                                  }
                                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100"
                                >
                                  Delete Request
                                </button>
                              </div>

                              {isChatOpen(request.id) && user && (
                                <RequestChatPanel
                                  requestId={request.id}
                                  currentUser={user}
                                />
                              )}
                            </div>
                          );
                        };

                        return (
                          <>
                            <section>
                              <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
                                Active Requests ({activeReceivedRequests.length})
                              </h2>
                              {activeReceivedRequests.length === 0 ? (
                                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
                                  No active requests right now.
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  {activeReceivedRequests.map((req) =>
                                    renderReceivedCard(req, null)
                                  )}
                                </div>
                              )}
                            </section>

                            {pastReceivedRequests.length > 0 && (
                              <section>
                                <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                                  Past Requests &amp; Chats (
                                  {pastReceivedRequests.length})
                                </h2>
                                <div className="space-y-4">
                                  {pastReceivedRequests.map((req) =>
                                    renderReceivedCard(
                                      req,
                                      getRequestPastReason(req)
                                    )
                                  )}
                                </div>
                              </section>
                            )}
                          </>
                        );
                      })()}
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
                    <p className="mt-2 text-sm text-[var(--text-muted)]">
                      Keep track of items you&apos;ve requested and message the
                      owner directly.
                    </p>
                  </div>

                  {myRequests.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
                      <div className="text-5xl">💌</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        You haven&apos;t requested anything yet
                      </h2>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        Browse the shelf and request something you need.
                      </p>
                      <Link
                        href="/"
                        className="mt-5 inline-block rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white"
                      >
                        Explore Items
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {(() => {
                        const renderMyRequestCard = (
                          request: ItemRequest,
                          pastReason: string | null
                        ) => {
                          const matchedListing = listings.find(
                            (l) => l.id === request.listingId
                          );
                          const detailLabel =
                            matchedListing?.mode === "Sell"
                              ? "Pickup / Note"
                              : matchedListing?.mode === "Giveaway"
                              ? "Pickup Time"
                              : matchedListing?.mode === "Exchange"
                              ? "Exchange"
                              : "Duration";
                          const isHighlighted = paramRequestId === request.id;

                          return (
                            <div
                              key={request.id}
                              id={`request-${request.id}`}
                              className={`rounded-2xl border bg-[var(--bg-card)] p-5 shadow-sm transition ${
                                isHighlighted
                                  ? "border-[var(--accent-highlight)] ring-2 ring-[var(--accent-highlight)]/40"
                                  : "border-[var(--border-soft)]"
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-lg font-extrabold">
                                      {request.itemName}
                                    </h3>
                                    {pastReason && (
                                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                                        {pastReason}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 text-sm text-[var(--text-muted)]">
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

                              <div className="mt-4 flex flex-wrap gap-4 text-sm text-[var(--text-muted)]">
                                <span>
                                  <strong>{detailLabel}:</strong>{" "}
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

                              {!pastReason && request.status === "Pending" && (
                                <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
                                  ⏳ Waiting for the owner to respond.
                                </div>
                              )}

                              <div className="mt-4 flex flex-wrap gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => toggleChat(request.id)}
                                  className="rounded-xl border border-[var(--border-input)] bg-[var(--bg-page-alt)] px-4 py-2 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                                >
                                  {isChatOpen(request.id)
                                    ? "Hide Chat"
                                    : "💬 Chat with Owner"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteRequest(request.id)
                                  }
                                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                                >
                                  {request.status === "Pending" && !pastReason
                                    ? "Cancel Request"
                                    : "Delete Request"}
                                </button>
                              </div>

                              {isChatOpen(request.id) && user && (
                                <RequestChatPanel
                                  requestId={request.id}
                                  currentUser={user}
                                />
                              )}
                            </div>
                          );
                        };

                        return (
                          <>
                            <section>
                              <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
                                Active Requests ({activeMyRequests.length})
                              </h2>
                              {activeMyRequests.length === 0 ? (
                                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
                                  No active requests right now.
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  {activeMyRequests.map((req) =>
                                    renderMyRequestCard(req, null)
                                  )}
                                </div>
                              )}
                            </section>

                            {pastMyRequests.length > 0 && (
                              <section>
                                <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                                  Past Requests &amp; Chats (
                                  {pastMyRequests.length})
                                </h2>
                                <div className="space-y-4">
                                  {pastMyRequests.map((req) =>
                                    renderMyRequestCard(
                                      req,
                                      getRequestPastReason(req)
                                    )
                                  )}
                                </div>
                              </section>
                            )}
                          </>
                        );
                      })()}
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
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        Mark requests as fulfilled once you find what you
                        needed.
                      </p>
                    </div>

                    <Link
                      href="/wanted"
                      className="rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-white hover:opacity-90"
                    >
                      + Post Wanted Request
                    </Link>
                  </div>

                  {myWantedRequests.length === 0 &&
                  deletedWantedPosterThreads.length === 0 &&
                  helperWantedThreads.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
                      <div className="text-5xl">🔎</div>
                      <h2 className="mt-4 text-xl font-extrabold">
                        No wanted requests or chats yet
                      </h2>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        Ask the campus community for an item you need, or chat on
                        someone else&apos;s wanted post on the homepage.
                      </p>
                      <Link
                        href="/wanted"
                        className="mt-5 inline-block rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white"
                      >
                        Post a Wanted Request
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {(() => {
                        const renderWantedThreadCard = (
                          thread: WantedThread,
                          counterpartRole: "helper" | "poster",
                          badgeLabel?: string
                        ) => {
                          const open = isWantedThreadOpen(
                            thread.threadKey,
                            thread.wantedId,
                            thread.helperId,
                            thread.wantedItemName
                          );
                          const counterpartName =
                            counterpartRole === "helper"
                              ? thread.helperName
                              : thread.posterName;

                          return (
                            <div
                              key={thread.threadKey}
                              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page-alt)] p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-extrabold text-[var(--text-main)]">
                                      {counterpartRole === "helper"
                                        ? `Response from ${counterpartName}`
                                        : thread.wantedItemName}
                                    </p>
                                    {badgeLabel && (
                                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                                        {badgeLabel}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                    {counterpartRole === "poster"
                                      ? `Posted by ${counterpartName} · `
                                      : ""}
                                    Latest: &ldquo;{thread.lastMessage.body}
                                    &rdquo;
                                  </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleWantedThread(thread.threadKey, open)
                                    }
                                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                                  >
                                    {open ? "Hide Chat" : "💬 Open Chat"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteWantedThread(thread)
                                    }
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                                  >
                                    Delete Chat
                                  </button>
                                </div>
                              </div>

                              {open && user && (
                                <WantedChatPanel
                                  wantedId={thread.wantedId}
                                  wantedItemName={thread.wantedItemName}
                                  posterId={thread.posterId}
                                  posterName={thread.posterName}
                                  helperId={thread.helperId}
                                  helperName={thread.helperName}
                                  currentUser={user}
                                  onCleared={() =>
                                    void handleDeleteWantedThread(thread)
                                  }
                                />
                              )}
                            </div>
                          );
                        };

                        const renderWantedPostCard = (
                          request: WantedRequest
                        ) => {
                          const postThreads = allWantedThreads.filter(
                            (t) =>
                              t.wantedId === request.id &&
                              t.posterId === user.id
                          );

                          return (
                            <div
                              key={request.id}
                              className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-5 shadow-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap gap-2">
                                    <span className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-xs font-bold text-[var(--text-main)]">
                                      {request.category}
                                    </span>
                                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                                      {request.type}
                                    </span>
                                  </div>
                                  <h3 className="mt-3 text-lg font-extrabold">
                                    {request.itemName}
                                  </h3>
                                  <p className="mt-1 text-sm text-[var(--text-muted)]">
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

                              {postThreads.length > 0 && (
                                <div className="mt-4 space-y-2.5">
                                  {postThreads.map((t) =>
                                    renderWantedThreadCard(t, "helper")
                                  )}
                                </div>
                              )}

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                                <span className="text-xs text-[var(--text-muted)]">
                                  {request.deadline
                                    ? `Needed by ${request.deadline}`
                                    : "No deadline set"}
                                </span>

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleToggleWanted(request)
                                    }
                                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-page-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
                                  >
                                    {request.status === "Open"
                                      ? "✓ Mark Fulfilled"
                                      : "Reopen"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteWanted(request.id)
                                    }
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        };

                        return (
                          <>
                            <section>
                              <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
                                Active Wanted Posts (
                                {activeMyWantedRequests.length})
                              </h2>
                              {activeMyWantedRequests.length === 0 ? (
                                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
                                  No active wanted posts right now.
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  {activeMyWantedRequests.map(
                                    renderWantedPostCard
                                  )}
                                </div>
                              )}
                            </section>

                            {(pastMyWantedRequests.length > 0 ||
                              deletedWantedPosterThreads.length > 0) && (
                              <section>
                                <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                                  Past Wanted Posts &amp; Chats (
                                  {pastMyWantedRequests.length +
                                    deletedWantedPosterThreads.length}
                                  )
                                </h2>
                                <div className="space-y-4">
                                  {pastMyWantedRequests.map(
                                    renderWantedPostCard
                                  )}
                                  {deletedWantedPosterThreads.map((t) =>
                                    renderWantedThreadCard(
                                      t,
                                      "helper",
                                      `${t.wantedItemName} · Post Deleted`
                                    )
                                  )}
                                </div>
                              </section>
                            )}

                            {(activeHelperWantedThreads.length > 0 ||
                              pastHelperWantedThreads.length > 0) && (
                              <section className="space-y-4 border-t border-[var(--border-soft)] pt-6">
                                <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                                  Wanted Items I Offered to Help With
                                </h2>

                                {activeHelperWantedThreads.length > 0 && (
                                  <div className="space-y-2.5">
                                    <p className="text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
                                      Active Offers (
                                      {activeHelperWantedThreads.length})
                                    </p>
                                    {activeHelperWantedThreads.map((t) =>
                                      renderWantedThreadCard(t, "poster", "Open")
                                    )}
                                  </div>
                                )}

                                {pastHelperWantedThreads.length > 0 && (
                                  <div className="space-y-2.5">
                                    <p className="text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                                      Past Offers &amp; Chats (
                                      {pastHelperWantedThreads.length})
                                    </p>
                                    {pastHelperWantedThreads.map((t) => {
                                      const parent = wantedRequests.find(
                                        (w) => w.id === t.wantedId
                                      );
                                      return renderWantedThreadCard(
                                        t,
                                        "poster",
                                        parent ? "Fulfilled" : "Post Deleted"
                                      );
                                    })}
                                  </div>
                                )}
                              </section>
                            )}
                          </>
                        );
                      })()}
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
                    <p className="mt-2 text-sm text-[var(--text-muted)]">
                      Your ShareShelf account information.
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] shadow-sm">
                    <div
                      className="p-8 text-white"
                      style={{ background: "var(--dashboard-gradient)" }}
                    >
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
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-accent)]">
                          Full Name
                        </p>
                        <p className="mt-2 font-semibold">
                          {user.name || "Not available"}
                        </p>
                      </div>

                      <div className="border-t border-[var(--border-soft)] pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-accent)]">
                          Email Address
                        </p>
                        <p className="mt-2 font-semibold">
                          {user.email || "Not available"}
                        </p>
                      </div>

                      <div className="border-t border-[var(--border-soft)] pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-accent)]">
                          Account Activity
                        </p>

                        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                          <div className="rounded-xl bg-[var(--bg-soft)] p-4">
                            <p className="text-sm text-[var(--text-main)]">
                              Listings
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {myListings.length}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[var(--bg-warm-tint)] p-4">
                            <p className="text-sm text-[var(--text-main)]">
                              Requests Sent
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {myRequests.length}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[var(--bg-soft-accent)] p-4">
                            <p className="text-sm text-[var(--text-main)]">
                              Requests Received
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">
                              {receivedRequests.length}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-[var(--border-soft)] pt-5">
                        <button
                          onClick={() => void handleLogout()}
                          className="rounded-xl border border-[var(--border-input)] px-5 py-3 text-sm font-bold text-[var(--text-main)] transition hover:bg-[var(--bg-soft)]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setEditingId(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[var(--text-main)]">
                Edit Listing
              </h2>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-sm font-bold text-[var(--text-main)]"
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
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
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
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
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
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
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
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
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
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Quantity Available
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Contact Information
                  </label>
                  <input
                    value={editContact}
                    onChange={(e) => setEditContact(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                  />
                </div>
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
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl bg-[var(--bg-soft)] p-3 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editBidding}
                  onChange={(e) => setEditBidding(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Enable offers / bidding
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="rounded-xl border border-[var(--border-input)] px-4 py-2.5 text-sm font-bold text-[var(--text-main)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90"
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

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--bg-page-alt)] text-[var(--text-main)] flex items-center justify-center p-6 font-bold">
          Loading your ShareShelf dashboard...
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
