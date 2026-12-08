"use client";

import { useEffect, useState } from "react";
import { getListings } from "@/lib/localListings";
import {
  getRequests,
  updateRequestStatus,
} from "@/lib/localRequests";

type User = {
  id?: string;
  name?: string;
  email?: string;
  [key: string]: any;
};

type RequestItem = {
  id: string;
  itemName: string;
  listingId?: string | null;
  ownerId?: string | null;
  ownerName?: string;
  ownerEmail?: string;
  requesterId?: string;
  requesterName?: string;
  requesterEmail?: string;
  duration?: string;
  message?: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt?: string;
};

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [activeTab, setActiveTab] = useState("Overview");

  useEffect(() => {
    const savedUser = localStorage.getItem("shareshelf-user");

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    setListings(getListings() || []);
    setRequests(getRequests() || []);
  }, []);

  const userId = user?.id;
  const userEmail = user?.email?.toLowerCase();

  const myListings = listings.filter((item: any) => {
    return (
      item.ownerId === userId ||
      item.userId === userId ||
      item.createdBy === userId ||
      item.ownerEmail?.toLowerCase() === userEmail ||
      item.email?.toLowerCase() === userEmail
    );
  });

  const receivedRequests = requests.filter((request) => {
    return (
      request.ownerId === userId ||
      request.ownerEmail?.toLowerCase() === userEmail
    );
  });

  const myRequests = requests.filter((request) => {
    return (
      request.requesterId === userId ||
      request.requesterEmail?.toLowerCase() === userEmail
    );
  });

  const pendingReceived = receivedRequests.filter(
    (request) => request.status === "Pending"
  );

  const acceptedRequests = myRequests.filter(
    (request) => request.status === "Accepted"
  );

  const rejectedRequests = myRequests.filter(
    (request) => request.status === "Rejected"
  );

  function refreshRequests() {
    setRequests(getRequests() || []);
  }

  function handleStatusChange(
    requestId: string,
    status: "Accepted" | "Rejected"
  ) {
    updateRequestStatus(requestId, status);
    refreshRequests();
  }

  function handleLogout() {
    localStorage.removeItem("shareshelf-user");
    window.location.href = "/";
  }

  const displayName = user?.name || "ShareShelf Member";
  const firstName = displayName.split(" ")[0];

  const menuItems = [
    { name: "Overview", icon: "◈" },
    { name: "My Listings", icon: "▤" },
    { name: "Requests Received", icon: "↙" },
    { name: "My Requests", icon: "↗" },
    { name: "Profile", icon: "◎" },
  ];

  function getStatusStyle(status: string) {
    if (status === "Accepted") {
      return "bg-green-100 text-green-700";
    }

    if (status === "Rejected") {
      return "bg-red-100 text-red-700";
    }

    return "bg-amber-100 text-amber-700";
  }

  function getItemName(item: any) {
    return item.name || item.title || "Untitled Item";
  }

  function getItemCategory(item: any) {
    return item.category || "Other";
  }

  function getItemImage(item: any) {
    return item.image || item.imageUrl || item.photo || "";
  }

  return (
    <main className="min-h-screen bg-[#FFF9F3] text-[#542F62]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#EADDE8] bg-[#FFF9F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a href="/" className="flex items-center gap-2">
            <span className="text-2xl">🌷</span>
            <span className="text-xl font-extrabold tracking-tight">
              Share<span className="text-[#AF68A2]">Shelf</span>
            </span>
          </a>

          <div className="flex items-center gap-4">
            <a
              href="/"
              className="hidden text-sm font-semibold text-[#765B83] hover:text-[#542F62] sm:block"
            >
              Browse Items
            </a>

            <div className="flex items-center gap-2 rounded-full bg-[#F2E7F1] px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#AF68A2] text-sm font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <span className="hidden text-sm font-semibold sm:block">
                {firstName}
              </span>
            </div>

            <button
              onClick={handleLogout}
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
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#AF68A2]">
                Your Space
              </p>
              <h2 className="mt-2 text-xl font-extrabold">
                Dashboard
              </h2>
              <p className="mt-1 text-sm text-[#8A7192]">
                Manage your ShareShelf activity
              </p>
            </div>

            <nav className="flex gap-2 overflow-x-auto lg:flex-col">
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
                </button>
              ))}
            </nav>

            <div className="mt-6 hidden rounded-xl bg-gradient-to-br from-[#F3E4F2] to-[#FBE7DF] p-4 lg:block">
              <p className="text-sm font-bold">Sharing is caring 💜</p>
              <p className="mt-1 text-xs leading-5 text-[#765B83]">
                Every item you share makes campus life a little easier for
                someone.
              </p>
              <a
                href="/list"
                className="mt-3 inline-block text-xs font-bold underline underline-offset-4"
              >
                List something →
              </a>
            </div>
          </div>
        </aside>

        {/* Main Dashboard */}
        <section className="min-w-0 flex-1">
          {/* OVERVIEW */}
          {activeTab === "Overview" && (
            <div>
              <div className="mb-7 rounded-3xl bg-gradient-to-r from-[#542F62] via-[#76518D] to-[#AF68A2] p-7 text-white shadow-lg sm:p-9">
                <p className="text-sm font-medium text-white/75">
                  Welcome back,
                </p>

                <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
                  Hello, {firstName}! 👋
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/85">
                  Here's what's happening with your ShareShelf account.
                  Share what you don't need and discover what someone else
                  might be looking for.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="/list"
                    className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#542F62] transition hover:bg-[#FFF3F9]"
                  >
                    + List an Item
                  </a>

                  <a
                    href="/"
                    className="rounded-xl border border-white/40 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    Explore Items
                  </a>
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
                    title: "Requests Sent",
                    value: myRequests.length,
                    icon: "📨",
                    color: "bg-[#EDE8F7]",
                  },
                  {
                    title: "Pending",
                    value: pendingReceived.length,
                    icon: "⏳",
                    color: "bg-[#FFF0D9]",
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

                    <p className="text-sm font-medium text-[#8A7192]">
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
                    <p className="mt-1 text-sm text-[#8A7192]">
                      Requests for your listed items
                    </p>
                  </div>

                  <button
                    onClick={() => setActiveTab("Requests Received")}
                    className="text-sm font-bold text-[#AF68A2] hover:underline"
                  >
                    View all →
                  </button>
                </div>

                {receivedRequests.length === 0 ? (
                  <div className="rounded-xl bg-[#FFF9F3] p-8 text-center">
                    <div className="text-4xl">📬</div>
                    <p className="mt-3 font-bold">No requests yet</p>
                    <p className="mt-1 text-sm text-[#8A7192]">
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
                          <p className="mt-1 text-sm text-[#8A7192]">
                            Requested by {request.requesterName}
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
                  <p className="mt-2 text-sm text-[#8A7192]">
                    Items you have posted on ShareShelf
                  </p>
                </div>

                <a
                  href="/list"
                  className="rounded-xl bg-[#542F62] px-5 py-3 text-sm font-bold text-white hover:bg-[#3E214B]"
                >
                  + Add Listing
                </a>
              </div>

              {myListings.length === 0 ? (
                <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                  <div className="text-5xl">📦</div>
                  <h2 className="mt-4 text-xl font-extrabold">
                    You haven't listed anything yet
                  </h2>
                  <p className="mt-2 text-sm text-[#8A7192]">
                    Give your unused items a new life by listing them.
                  </p>
                  <a
                    href="/list"
                    className="mt-5 inline-block rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white"
                  >
                    Create Your First Listing
                  </a>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {myListings.map((item: any, index: number) => (
                    <div
                      key={item.id || index}
                      className="overflow-hidden rounded-2xl border border-[#EADDE8] bg-white shadow-sm"
                    >
                      {getItemImage(item) ? (
                        <img
                          src={getItemImage(item)}
                          alt={getItemName(item)}
                          className="h-48 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[#F3E4F2] to-[#FBE7DF] text-5xl">
                          📦
                        </div>
                      )}

                      <div className="p-5">
                        <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#76518D]">
                          {getItemCategory(item)}
                        </span>

                        <h3 className="mt-3 text-lg font-extrabold">
                          {getItemName(item)}
                        </h3>

                        <p className="mt-2 text-sm font-bold text-[#AF68A2]">
                          {item.price || item.type || "Available"}
                        </p>

                        <div className="mt-4 flex items-center justify-between">
                          <span className="text-xs text-[#8A7192]">
                            Your Listing
                          </span>
                          <span className="rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-bold text-green-700">
                            Active
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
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
                <p className="mt-2 text-sm text-[#8A7192]">
                  Manage requests from people interested in your items.
                </p>
              </div>

              {receivedRequests.length === 0 ? (
                <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                  <div className="text-5xl">📬</div>
                  <h2 className="mt-4 text-xl font-extrabold">
                    Nothing here yet
                  </h2>
                  <p className="mt-2 text-sm text-[#8A7192]">
                    When someone requests one of your items, you'll see it here.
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
                          <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#76518D]">
                            {request.itemName}
                          </span>

                          <h3 className="mt-3 text-lg font-extrabold">
                            {request.requesterName}
                          </h3>

                          <p className="mt-1 text-sm text-[#8A7192]">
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

                      {request.status === "Pending" && (
                        <div className="mt-5 flex flex-wrap gap-3">
                          <button
                            onClick={() =>
                              handleStatusChange(request.id, "Accepted")
                            }
                            className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-green-700"
                          >
                            ✓ Accept Request
                          </button>

                          <button
                            onClick={() =>
                              handleStatusChange(request.id, "Rejected")
                            }
                            className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100"
                          >
                            ✕ Reject
                          </button>
                        </div>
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
                <p className="mt-2 text-sm text-[#8A7192]">
                  Keep track of items you've requested from others.
                </p>
              </div>

              {myRequests.length === 0 ? (
                <div className="rounded-2xl border border-[#EADDE8] bg-white p-12 text-center shadow-sm">
                  <div className="text-5xl">💌</div>
                  <h2 className="mt-4 text-xl font-extrabold">
                    You haven't requested anything yet
                  </h2>
                  <p className="mt-2 text-sm text-[#8A7192]">
                    Browse the shelf and request something you need.
                  </p>
                  <a
                    href="/"
                    className="mt-5 inline-block rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white"
                  >
                    Explore Items
                  </a>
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
                          <p className="mt-1 text-sm text-[#8A7192]">
                            Requested from {request.ownerName || "Listing owner"}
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

                        <span>
                          <strong>Owner:</strong>{" "}
                          {request.ownerEmail || "Not available"}
                        </span>
                      </div>

                      {request.status === "Accepted" && (
                        <div className="mt-4 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700">
                          🎉 Your request has been accepted!
                        </div>
                      )}

                      {request.status === "Rejected" && (
                        <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                          This request was declined.
                        </div>
                      )}

                      {request.status === "Pending" && (
                        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-700">
                          ⏳ Waiting for the owner to respond.
                        </div>
                      )}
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
                <p className="mt-2 text-sm text-[#8A7192]">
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
                      <p className="mt-1 text-sm text-white/80">
                        ShareShelf Member
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-5 p-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#AF68A2]">
                      Full Name
                    </p>
                    <p className="mt-2 font-semibold">
                      {user?.name || "Not available"}
                    </p>
                  </div>

                  <div className="border-t border-[#F0E6F0] pt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#AF68A2]">
                      Email Address
                    </p>
                    <p className="mt-2 font-semibold">
                      {user?.email || "Not available"}
                    </p>
                  </div>

                  <div className="border-t border-[#F0E6F0] pt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#AF68A2]">
                      Account Activity
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div className="rounded-xl bg-[#F3E4F2] p-4">
                        <p className="text-sm text-[#76518D]">
                          Listings
                        </p>
                        <p className="mt-1 text-2xl font-extrabold">
                          {myListings.length}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#FBE7DF] p-4">
                        <p className="text-sm text-[#9B5D64]">
                          Requests Sent
                        </p>
                        <p className="mt-1 text-2xl font-extrabold">
                          {myRequests.length}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#EDE8F7] p-4">
                        <p className="text-sm text-[#76518D]">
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
                      onClick={handleLogout}
                      className="rounded-xl border border-[#D9C8DC] px-5 py-3 text-sm font-bold text-[#542F62] transition hover:bg-[#F3E4F2]"
                    >
                      Log Out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}