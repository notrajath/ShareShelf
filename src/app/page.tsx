"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { signOutUser, useAuthUser } from "@/lib/useAuthUser";
import {
  fetchAllBids,
  fetchListings,
  getListingLifecycle,
  getUnavailableLabel,
  getUniqueBidderBids,
} from "@/lib/marketplace";
import { getListingFallbackImage } from "@/lib/categoryVisuals";
import type { Listing, ListingBid } from "@/lib/types";
import AuctionBiddingPanel from "@/components/AuctionBiddingPanel";
import NotificationBell from "@/components/NotificationBell";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import WantedRequestsSection from "@/components/WantedRequestsSection";

const categories = [
  { name: "All Items", image: "/images/cat-all.jpg" },
  { name: "Books", image: "/images/cat-books.jpg" },
  { name: "Electronics", image: "/images/cat-electronics.jpg" },
  { name: "Stationery", image: "/images/cat-stationery.jpg" },
  { name: "Sports", image: "/images/cat-sports.jpg" },
  { name: "Fashion", image: "/images/cat-fashion.jpg" },
  { name: "Hostel Essentials", image: "/images/cat-hostel.jpg" },
  { name: "Tools & Equipment", image: "/images/cat-tools.jpg" },
  { name: "Other", image: "/images/cat-other.jpg" },
];

export default function Home() {
  const { user: currentUser } = useAuthUser();
  const [listings, setListings] = useState<Listing[]>([]);
  const [bids, setBids] = useState<ListingBid[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [selectedItem, setSelectedItem] = useState<Listing | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      try {
        const [data, bidRows] = await Promise.all([
          fetchListings(),
          fetchAllBids(),
        ]);
        if (active) {
          setListings(data);
          setBids(bidRows);
          setLoadError("");
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Could not load listings from database."
          );
        }
      } finally {
        if (active) setLoadingListings(false);
      }
    }

    void load();

    const channel = supabase
      .channel("public:listings-and-bids")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => {
          void load();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bids" },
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

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleListings = listings.filter(
    (item) => !getListingLifecycle(item, nowMs).hideFromHomepage
  );
  const filteredItems = visibleListings.filter((item) => {
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.category.toLowerCase().includes(normalizedSearch) ||
      item.ownerName.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      activeCategory === "All Items" || item.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  function getIsOwner(item: Listing) {
    return Boolean(currentUser && item.ownerId === currentUser.id);
  }

  function getRequestHref(item: Listing) {
    return `/request?listingId=${encodeURIComponent(item.id)}&item=${encodeURIComponent(
      item.name
    )}`;
  }

  function getBidsForItem(listingId: string) {
    return getUniqueBidderBids(
      bids.filter((bid) => bid.listingId === listingId)
    );
  }

  return (
    <main className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] font-sans transition-colors duration-300">
      {/* NAVIGATION */}
      <nav className="bg-[var(--bg-surface)] border-b border-[var(--border-soft)] sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center gap-3">
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap text-2xl font-black tracking-tight text-[var(--text-main)]"
          >
            Share<span className="text-[var(--accent-highlight)]">Shelf.</span>
          </Link>

          <div className="hidden lg:flex gap-7 text-sm font-semibold text-[var(--accent-secondary)] whitespace-nowrap">
            <Link href="/" className="text-[var(--accent-highlight)]">
              Home
            </Link>
            <a href="#browse" className="hover:opacity-80">
              Browse Items
            </a>
            <a href="#wanted" className="hover:opacity-80">
              Looking For
            </a>
            <a href="#how" className="hover:opacity-80">
              How It Works
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3 whitespace-nowrap">
            <ThemeSwitcher />

            {currentUser ? (
              <>
                <NotificationBell user={currentUser} />

                <Link
                  href="/dashboard"
                  className="cursor-pointer font-semibold text-sm text-[var(--text-main)] hover:text-[var(--accent-highlight)] transition"
                >
                  Hi, {currentUser.name.split(" ")[0]}
                </Link>

                <button
                  onClick={() => void signOutUser()}
                  className="px-2.5 py-2 text-sm font-bold text-[var(--text-main)] hover:text-[var(--accent-highlight)] transition"
                >
                  Log Out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="px-3 py-2 text-sm font-bold text-[var(--text-main)] hover:text-[var(--accent-highlight)] transition"
              >
                Log In
              </Link>
            )}

            <Link
              href="/list"
              className="bg-[var(--accent-secondary)] text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition"
            >
              + List an Item
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section
        className="relative overflow-hidden text-white transition-all duration-300"
        style={{ background: "var(--hero-gradient)" }}
      >
        <div className="absolute -right-32 -top-32 w-[500px] h-[500px] border border-white/20 rounded-full" />
        <div className="absolute -right-10 -top-10 w-[300px] h-[300px] border border-white/20 rounded-full" />
        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-black/20 to-transparent" />

        <div className="max-w-7xl mx-auto px-6 py-16 md:py-24 relative grid lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 bg-white/20 border border-white/30 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              YOUR CAMPUS. YOUR COMMUNITY.
            </span>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-[1.1] tracking-tight mt-6">
              Find what you need.
              <span
                className="block mt-2"
                style={{ color: "var(--text-hero-highlight)" }}
              >
                Share what you have.
              </span>
            </h1>

            <p className="mt-6 text-base md:text-lg text-white/90 max-w-xl leading-7">
              A student-powered marketplace to borrow, lend,
              exchange and reuse everyday campus essentials.
              Why buy new when someone nearby can share?
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#browse"
                className="bg-[var(--accent-primary)] text-white px-7 py-3.5 rounded-xl font-bold hover:opacity-95 transition shadow-lg"
              >
                Explore Items →
              </a>

              <Link
                href="/list"
                className="bg-white/15 border border-white/50 text-white px-7 py-3.5 rounded-xl font-bold hover:bg-white/25 transition backdrop-blur-sm"
              >
                Start Sharing
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border-4 border-white/25 shadow-2xl bg-white/10 backdrop-blur-xs">
              <img
                src="/images/hero-campus.jpg"
                alt="Campus students collaborating and sharing study resources"
                className="w-full h-64 sm:h-80 lg:h-[360px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH */}
      <section className="max-w-5xl mx-auto px-6 -mt-8 relative z-10">
        <div className="bg-[var(--bg-surface)] p-3 rounded-2xl shadow-xl border border-[var(--border-soft)] flex gap-3">
          <div className="flex items-center pl-4 text-[var(--accent-highlight)] text-xl">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-5 w-5"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search textbooks, calculators, sports equipment..."
            className="flex-1 min-w-0 bg-transparent px-2 py-4 outline-none text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
          />

          <button
            onClick={() =>
              document.getElementById("browse")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="bg-[var(--accent-coral)] text-white px-7 py-3 rounded-xl font-bold hover:opacity-90 transition"
          >
            Search
          </button>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-6 pt-20">
        <div>
          <p className="text-[var(--text-accent)] text-xs font-black tracking-[0.2em] uppercase">
            FIND YOUR NEXT ESSENTIAL
          </p>

          <h2 className="text-3xl font-black text-[var(--text-main)] mt-3">
            Explore Categories
          </h2>

          <p className="text-[var(--text-muted)] mt-2">
            Everything you need for everyday campus life.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3 mt-8">
          {categories.map((category) => (
            <button
              key={category.name}
              onClick={() => {
                setActiveCategory(category.name);
                document.getElementById("browse")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className={`group rounded-2xl p-2.5 text-center border transition hover:-translate-y-1 hover:shadow-md cursor-pointer ${
                activeCategory === category.name
                  ? "bg-[var(--accent-secondary)] text-white border-[var(--accent-secondary)] shadow-md"
                  : "bg-[var(--bg-surface)] border-[var(--border-soft)] text-[var(--text-main)] hover:border-[var(--accent-coral)]"
              }`}
            >
              <div className="overflow-hidden rounded-xl h-16 w-full bg-[var(--bg-soft)]">
                <img
                  src={category.image}
                  alt={category.name}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <p className="font-bold mt-2 text-xs leading-snug">
                {category.name}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* ITEMS */}
      <section id="browse" className="max-w-7xl mx-auto px-6 py-20">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <p className="text-[var(--text-accent)] text-xs font-black tracking-[0.2em] uppercase">
              FROM YOUR CAMPUS COMMUNITY
            </p>

            <h2 className="text-3xl font-black text-[var(--text-main)] mt-3">
              Recently Shared
            </h2>

            <p className="text-[var(--text-muted)] mt-2">
              Click any item to view details, place a bid, or request it.
            </p>
          </div>

          <span className="text-sm font-bold text-[var(--text-accent)]">
            {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"} found
          </span>
        </div>

        {loadError && (
          <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {loadError}
          </div>
        )}

        {loadingListings ? (
          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="h-80 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12 px-6 bg-[var(--bg-surface)] rounded-3xl mt-8 border border-[var(--border-soft)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-soft)] text-[var(--accent-highlight)]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-7 w-7"
              >
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
            </div>
            <h3 className="font-bold text-xl mt-4 text-[var(--text-main)]">
              {listings.length === 0 ? "No items shared yet" : "No items found"}
            </h3>
            <p className="text-[var(--text-muted)] mt-2 text-sm">
              {listings.length === 0
                ? "Be the first student on campus to share an item!"
                : "Try another search or category, or post a wanted request below."}
            </p>
            <Link
              href="/list"
              className="mt-5 inline-block rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white hover:opacity-90"
            >
              + List an Item
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-9">
            {filteredItems.map((item) => {
              const isOwner = getIsOwner(item);
              const lifecycle = getListingLifecycle(item, nowMs);
              const isReserved = lifecycle.effectiveStatus === "Reserved";
              const isUnavailable = lifecycle.effectiveStatus === "Unavailable";
              const itemBids = getBidsForItem(item.id);
              const topBid = itemBids[0];
              const unavailableText = getUnavailableLabel(item.mode);
              const cardPhoto =
                item.imageUrl || getListingFallbackImage(item.category);

              return (
                <article
                  key={item.id}
                  className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-soft)] overflow-hidden hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
                >
                  {/* ITEM IMAGE */}
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="bg-[var(--bg-soft)] h-48 w-full flex items-center justify-center overflow-hidden relative text-left cursor-pointer group"
                  >
                    <img
                      src={cardPhoto}
                      alt={item.name}
                      className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                    />

                    {!item.imageUrl && (
                      <span className="absolute bottom-2 right-2 rounded-lg bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                        {item.category}
                      </span>
                    )}

                    {isUnavailable && (
                      <span className="absolute top-3 left-3 rounded-full bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-bold text-white shadow">
                        {unavailableText}
                      </span>
                    )}

                    {isReserved && (
                      <span className="absolute top-3 left-3 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-white shadow">
                        ⏳ Reserved (24h Hold)
                      </span>
                    )}

                    {!isUnavailable && !isReserved && item.bidding && (
                      <span className="absolute top-3 left-3 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900 shadow-sm">
                        {topBid ? `🔨 Top Bid: ₹${topBid.amount}` : "🔨 Auction Open"}
                      </span>
                    )}
                  </button>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-accent)]">
                        {item.category}
                      </span>

                      <span className="text-[11px] bg-[var(--bg-soft-accent)] text-[var(--text-main)] px-3 py-1 rounded-full font-bold">
                        {item.mode}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="text-left font-extrabold text-lg mt-3 text-[var(--text-main)] hover:text-[var(--accent-highlight)] transition cursor-pointer"
                    >
                      {item.name}
                    </button>

                    <p className="text-sm text-[var(--text-muted)] mt-2">
                      {item.condition} · By {item.ownerName}
                      {item.quantity > 1 ? ` · Qty: ${item.quantity}` : ""}
                    </p>

                    <div className="border-t border-[var(--border-soft)] mt-auto pt-4 flex justify-between items-center gap-2">
                      <div>
                        <span className="font-black text-[var(--text-main)]">
                          {topBid ? `₹${topBid.amount}` : item.price}
                        </span>
                        {topBid && (
                          <p className="text-[10px] font-semibold text-[var(--text-muted)]">
                            {itemBids.length} {itemBids.length === 1 ? "bid" : "bids"}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="border border-[var(--border-input)] text-[var(--text-main)] px-3 py-2 rounded-lg text-xs font-bold hover:bg-[var(--bg-soft)] transition"
                        >
                          Details
                        </button>

                        {isOwner ? (
                          <Link
                            href="/dashboard"
                            className="bg-[var(--bg-soft-accent)] text-[var(--text-main)] px-3 py-2 rounded-lg text-xs font-bold hover:opacity-85 transition"
                          >
                            Your Listing
                          </Link>
                        ) : isUnavailable ? (
                          <span className="bg-[var(--bg-soft)] text-[var(--text-muted)] px-3 py-2 rounded-lg text-xs font-bold">
                            {unavailableText}
                          </span>
                        ) : (
                          <Link
                            href={getRequestHref(item)}
                            className="bg-[var(--accent-primary)] text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:opacity-90 transition"
                          >
                            {isReserved
                              ? "Backup Request"
                              : item.bidding
                              ? "Bid / Request"
                              : item.mode === "Sell"
                              ? "Buy"
                              : "Request"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* WANTED / LOOKING FOR */}
      <div id="wanted">
        <WantedRequestsSection />
      </div>

      {/* BIDDING FEATURE */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div
          className="rounded-3xl overflow-hidden text-white p-8 md:p-12 relative transition-all duration-300 grid md:grid-cols-[1.25fr_0.75fr] gap-8 items-center"
          style={{ background: "var(--banner-gradient)" }}
        >
          <div className="absolute -right-10 -bottom-28 w-80 h-80 border border-white/20 rounded-full" />

          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-black">
              Got your eye on something?
            </h2>

            <p className="mt-4 text-white/90 leading-7 max-w-xl">
              Send a quick request to borrow, exchange, or buy from students
              nearby — or raise bids on auction listings with one tap.
            </p>

            <Link
              href="/list"
              className="inline-block mt-7 bg-[var(--accent-primary)] text-white px-7 py-3.5 rounded-xl font-bold hover:opacity-95 transition"
            >
              Start Sharing →
            </Link>
          </div>

          <div className="relative rounded-2xl border border-white/25 bg-white/12 p-5 backdrop-blur-md shadow-xl">
            <div className="flex items-center justify-between text-xs text-white/85 font-semibold">
              <span>Example Auction Item</span>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-bold text-white">
                Active Bids
              </span>
            </div>
            <p className="mt-2 text-lg font-extrabold text-white">
              Casio Scientific Calculator
            </p>
            <div className="mt-3 flex items-baseline justify-between rounded-xl bg-black/20 px-3.5 py-2.5">
              <span className="text-xs text-white/80">Current Top Bid</span>
              <span className="text-xl font-black text-white">₹245</span>
            </div>
            <div className="mt-3 flex gap-2">
              <span className="flex-1 rounded-lg bg-white/20 py-1.5 text-center text-xs font-bold text-white">
                +₹5
              </span>
              <span className="flex-1 rounded-lg bg-white/20 py-1.5 text-center text-xs font-bold text-white">
                +₹10
              </span>
              <span className="flex-1 rounded-lg bg-white/20 py-1.5 text-center text-xs font-bold text-white">
                +₹20
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how"
        className="bg-[var(--bg-surface)] border-y border-[var(--border-soft)] py-20 transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[var(--text-accent)] text-xs font-black tracking-[0.2em]">
            SIMPLE. SOCIAL. SUSTAINABLE.
          </p>

          <h2 className="text-3xl md:text-4xl font-black text-[var(--text-main)] mt-3">
            Sharing made simple.
          </h2>

          <p className="text-[var(--text-muted)] mt-4">
            Three simple steps to make more of what you already have.
          </p>

          <div className="grid md:grid-cols-3 gap-8 mt-12">
            {[
              {
                image: "/images/how-discover.jpg",
                title: "01. Discover",
                description:
                  "Browse textbooks, electronics, and dorm gear shared by students nearby.",
              },
              {
                image: "/images/how-connect.jpg",
                title: "02. Connect",
                description:
                  "Send a request, place a bid, and coordinate pickup directly on campus.",
              },
              {
                image: "/images/how-reuse.jpg",
                title: "03. Reuse",
                description:
                  "Confirm handover on campus, save money, and reduce unnecessary waste.",
              },
            ].map((step) => (
              <div
                key={step.title}
                className="bg-[var(--bg-page)] rounded-2xl overflow-hidden border border-[var(--border-soft)] text-left shadow-sm"
              >
                <img
                  src={step.image}
                  alt={step.title}
                  className="h-44 w-full object-cover"
                />
                <div className="p-6">
                  <h3 className="font-black text-xl text-[var(--text-main)]">
                    {step.title}
                  </h3>

                  <p className="text-[var(--text-muted)] mt-2 text-sm leading-6">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        className="text-white py-12 transition-colors duration-300"
        style={{ background: "var(--footer-bg)" }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between gap-8">
            <div>
              <h2 className="text-3xl font-black">
                Share
                <span style={{ color: "var(--footer-accent)" }}>Shelf.</span>
              </h2>

              <p className="mt-3" style={{ color: "var(--footer-text)" }}>
                Your campus. Your community.
              </p>

              <p
                className="text-sm mt-2"
                style={{ color: "var(--footer-text)" }}
              >
                Share more. Buy less.
              </p>
            </div>

            <div
              className="flex flex-wrap gap-8 text-sm"
              style={{ color: "var(--footer-text)" }}
            >
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <a href="#browse" className="hover:text-white">
                Browse
              </a>
              <a href="#wanted" className="hover:text-white">
                Looking For
              </a>
              <a href="#how" className="hover:text-white">
                About
              </a>
              <Link href="/list" className="hover:text-white">
                List an Item
              </Link>
            </div>
          </div>

          <div
            className="border-t border-white/20 mt-9 pt-6 text-xs"
            style={{ color: "var(--footer-text)" }}
          >
            © 2026 ShareShelf. Built for students, by students.
          </div>
        </div>
      </footer>

      {/* ITEM DETAIL MODAL */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[var(--bg-soft)] relative flex h-52 items-center justify-center overflow-hidden">
              <img
                src={
                  selectedItem.imageUrl ||
                  getListingFallbackImage(selectedItem.category)
                }
                alt={selectedItem.name}
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close item details"
                className="absolute top-4 right-4 rounded-full bg-[var(--bg-card)] px-3 py-1.5 text-sm font-black text-[var(--text-main)] shadow hover:opacity-90"
              >
                ✕
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--bg-soft)] px-3 py-1 text-xs font-bold text-[var(--text-main)]">
                  {selectedItem.category}
                </span>
                <span className="rounded-full bg-[var(--bg-soft-accent)] px-3 py-1 text-xs font-bold text-[var(--text-accent)]">
                  {selectedItem.mode}
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  {selectedItem.condition}
                </span>
                {selectedItem.quantity > 1 && (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    {selectedItem.quantity} available
                  </span>
                )}
                {getListingLifecycle(selectedItem, nowMs).effectiveStatus ===
                  "Unavailable" && (
                  <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                    {getUnavailableLabel(selectedItem.mode)}
                  </span>
                )}
                {getListingLifecycle(selectedItem, nowMs).effectiveStatus ===
                  "Reserved" && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    ⏳ Reserved (24h Hold)
                  </span>
                )}
              </div>

              <h3 className="mt-4 text-2xl font-black text-[var(--text-main)]">
                {selectedItem.name}
              </h3>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Shared by <strong>{selectedItem.ownerName}</strong>
              </p>

              <p className="mt-4 text-sm leading-6 text-[var(--text-main)]">
                {selectedItem.description || "No description provided."}
              </p>

              {selectedItem.bidding && (
                <div className="mt-5">
                  <AuctionBiddingPanel
                    listing={selectedItem}
                    currentUser={currentUser}
                    bids={getBidsForItem(selectedItem.id)}
                    onBidPlaced={(bid) =>
                      setBids((prev) =>
                        [bid, ...prev].sort((a, b) => b.amount - a.amount)
                      )
                    }
                  />
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-[var(--border-soft)] pt-5">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Base Price
                  </p>
                  <p className="text-xl font-black text-[var(--text-main)]">
                    {selectedItem.price}
                  </p>
                </div>

                {getIsOwner(selectedItem) ? (
                  <Link
                    href="/dashboard"
                    className="rounded-xl bg-[var(--bg-soft-accent)] px-5 py-3 text-sm font-bold text-[var(--text-main)] hover:opacity-85"
                  >
                    Manage in Dashboard
                  </Link>
                ) : getListingLifecycle(selectedItem, nowMs).effectiveStatus ===
                  "Unavailable" ? (
                  <span className="rounded-xl bg-[var(--bg-soft)] px-5 py-3 text-sm font-bold text-[var(--text-muted)]">
                    {getUnavailableLabel(selectedItem.mode)}
                  </span>
                ) : (
                  <Link
                    href={getRequestHref(selectedItem)}
                    className="rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-bold text-white hover:opacity-90"
                  >
                    {getListingLifecycle(selectedItem, nowMs).effectiveStatus ===
                    "Reserved"
                      ? "Send Backup Request"
                      : selectedItem.mode === "Sell"
                      ? "Send Purchase Request"
                      : "Send Request"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
