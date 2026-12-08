"use client";

import { useState } from "react";
import Link from "next/link";
import { logout, useCurrentUser } from "@/lib/localAuth";
import { LocalListing, useListings } from "@/lib/localListings";
import { ensureDemoData } from "@/lib/demoSeed";
import WantedRequestsSection from "@/components/WantedRequestsSection";

type DisplayItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: string;
  owner: string;
  ownerId?: string;
  ownerEmail?: string;
  condition: string;
  mode: string;
  image?: string;
  emoji?: string;
  color?: string;
  bidding?: boolean;
  status?: "Available" | "Unavailable";
  isSample?: boolean;
};

const sampleItems: DisplayItem[] = [
  {
    id: "sample-1",
    name: "Engineering Mathematics",
    category: "Books",
    description:
      "B.S. Grewal textbook with clean pages and highlighted key formulas for Semester 1 & 2 exams.",
    price: "₹20 / day",
    owner: "Rahul S.",
    condition: "Like New",
    emoji: "📚",
    color: "bg-[#F6E1E9]",
    mode: "Borrow",
    bidding: false,
    status: "Available",
    isSample: true,
  },
  {
    id: "sample-2",
    name: "Scientific Calculator",
    category: "Electronics",
    description:
      "Casio FX-991EX ClassWiz calculator with fresh battery, ideal for engineering and stats exams.",
    price: "₹15 / day",
    owner: "Ananya R.",
    condition: "Good",
    emoji: "🧮",
    color: "bg-[#FBE7D7]",
    mode: "Borrow",
    bidding: true,
    status: "Available",
    isSample: true,
  },
  {
    id: "sample-3",
    name: "Cricket Bat",
    category: "Sports",
    description:
      "Full-size willow cricket bat with fresh grip for weekend hostel matches.",
    price: "₹30 / day",
    owner: "Arjun K.",
    condition: "Good",
    emoji: "🏏",
    color: "bg-[#EAE0F2]",
    mode: "Rent",
    bidding: false,
    status: "Available",
    isSample: true,
  },
  {
    id: "sample-4",
    name: "Drawing Instruments",
    category: "Stationery",
    description:
      "Complete geometry & engineering drawing compass box with set squares and French curves.",
    price: "₹10 / day",
    owner: "Priya M.",
    condition: "Like New",
    emoji: "📐",
    color: "bg-[#FCE9E8]",
    mode: "Exchange",
    bidding: true,
    status: "Available",
    isSample: true,
  },
];

const categories = [
  { name: "All Items", emoji: "✨" },
  { name: "Books", emoji: "📚" },
  { name: "Electronics", emoji: "💻" },
  { name: "Stationery", emoji: "✏️" },
  { name: "Sports", emoji: "⚽" },
  { name: "Fashion", emoji: "👕" },
  { name: "Hostel Essentials", emoji: "🛏️" },
  { name: "Tools & Equipment", emoji: "🛠️" },
  { name: "Other", emoji: "🎒" },
];

export default function Home() {
  const currentUser = useCurrentUser();
  const savedListings = useListings();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [selectedItem, setSelectedItem] = useState<DisplayItem | null>(null);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const mappedSavedItems: DisplayItem[] = savedListings.map(
    (item: LocalListing) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      description: item.description,
      price: item.price,
      owner: item.owner,
      ownerId: item.ownerId,
      ownerEmail: item.ownerEmail,
      condition: item.condition,
      mode: item.mode,
      image: item.image,
      bidding: item.bidding,
      status: item.status || "Available",
      isSample: false,
    })
  );

  const items: DisplayItem[] = [...mappedSavedItems, ...sampleItems];

  const normalizedSearch = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.category.toLowerCase().includes(normalizedSearch) ||
      item.owner.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch);

    const matchesCategory =
      activeCategory === "All Items" || item.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  function getIsOwner(item: DisplayItem) {
    return Boolean(
      currentUser &&
        !item.isSample &&
        ((item.ownerId && item.ownerId === currentUser.id) ||
          (item.ownerEmail &&
            item.ownerEmail.toLowerCase() === currentUser.email.toLowerCase()))
    );
  }

  function getRequestHref(item: DisplayItem) {
    return item.isSample
      ? `/request?item=${encodeURIComponent(item.name)}&sample=1&bidding=${
          item.bidding ? "1" : "0"
        }`
      : `/request?listingId=${encodeURIComponent(item.id)}&item=${encodeURIComponent(
          item.name
        )}`;
  }

  async function handleLoadDemo() {
    setLoadingDemo(true);
    try {
      await ensureDemoData(false);
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F9E5D5] text-[#542F62] font-sans">
      {/* NAVIGATION */}
      <nav className="bg-[#FFF9F3] border-b border-[#EBD5D9] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center gap-3">
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap text-2xl font-black tracking-tight text-[#542F62]"
          >
            Share<span className="text-[#AF68A2]">Shelf.</span>
          </Link>

          <div className="hidden md:flex gap-5 lg:gap-8 text-sm font-semibold text-[#6D55A1] whitespace-nowrap">
            <Link href="/" className="text-[#AF68A2]">
              Home
            </Link>
            <a href="#browse" className="hover:text-[#D8869D]">
              Browse Items
            </a>
            <a href="#wanted" className="hover:text-[#D8869D]">
              Looking For
            </a>
            <a href="#how" className="hover:text-[#D8869D]">
              How It Works
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3 whitespace-nowrap">
            {currentUser ? (
              <>
                <Link
                  href="/dashboard"
                  className="cursor-pointer font-semibold text-sm text-[#542F62] hover:text-[#AF68A2] transition"
                >
                  Hi, {currentUser.name.split(" ")[0]}
                </Link>

                <button
                  onClick={() => logout()}
                  className="px-3 py-2 text-sm font-bold text-[#542F62] hover:text-[#AF68A2] transition"
                >
                  Log Out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-bold text-[#542F62] hover:text-[#AF68A2] transition"
              >
                Log In
              </Link>
            )}

            <Link
              href="/list"
              className="bg-[#6D55A1] text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-sm font-bold hover:bg-[#542F62] transition"
            >
              + List an Item
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#6D55A1] via-[#AF68A2] to-[#F3A09A] text-white">
        <div className="absolute -right-32 -top-32 w-[500px] h-[500px] border border-white/20 rounded-full" />
        <div className="absolute -right-10 -top-10 w-[300px] h-[300px] border border-white/20 rounded-full" />
        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#542F62]/20 to-transparent" />

        <div className="max-w-7xl mx-auto px-6 py-24 md:py-32 relative">
          <div className="max-w-3xl">
            <span className="inline-block bg-white/20 border border-white/30 px-5 py-2 rounded-full text-sm font-semibold backdrop-blur-sm">
              🎓 YOUR CAMPUS. YOUR COMMUNITY.
            </span>

            <h1 className="text-5xl md:text-7xl font-black leading-[1.1] tracking-tight mt-8">
              Find what you need.
              <span className="block text-[#FFE5C8] mt-2">
                Share what you have.
              </span>
            </h1>

            <p className="mt-7 text-lg md:text-xl text-white/90 max-w-2xl leading-8">
              A student-powered marketplace to borrow, lend,
              exchange and reuse everyday campus essentials.
              Why buy new when someone nearby can share?
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="#browse"
                className="bg-[#542F62] text-white px-8 py-4 rounded-xl font-bold hover:bg-[#42234F] transition shadow-lg"
              >
                Explore Items →
              </a>

              <Link
                href="/list"
                className="bg-white/15 border border-white/50 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/25 transition backdrop-blur-sm"
              >
                Start Sharing
              </Link>
            </div>

            <div className="flex flex-wrap gap-8 mt-12 text-sm text-white/90 font-medium">
              <span>✦ Student community</span>
              <span>✦ Affordable access</span>
              <span>✦ Sustainable sharing</span>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH */}
      <section className="max-w-5xl mx-auto px-6 -mt-8 relative z-10">
        <div className="bg-[#FFF9F3] p-3 rounded-2xl shadow-xl border border-white flex gap-3">
          <div className="flex items-center pl-4 text-[#AF68A2] text-xl">
            ⌕
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search textbooks, calculators, sports equipment..."
            className="flex-1 min-w-0 bg-transparent px-2 py-4 outline-none text-sm text-[#542F62] placeholder:text-[#8E7389]"
          />

          <button
            onClick={() =>
              document.getElementById("browse")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="bg-[#D8869D] text-white px-7 py-3 rounded-xl font-bold hover:bg-[#AF68A2] transition"
          >
            Search
          </button>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-6 pt-20">
        <div>
          <p className="text-[#AF68A2] text-xs font-black tracking-[0.2em] uppercase">
            FIND YOUR NEXT ESSENTIAL
          </p>

          <h2 className="text-3xl font-black text-[#542F62] mt-3">
            Explore Categories
          </h2>

          <p className="text-[#6D5578] mt-2">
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
              className={`rounded-2xl p-4 text-center border transition hover:-translate-y-1 hover:shadow-md ${
                activeCategory === category.name
                  ? "bg-[#6D55A1] text-white border-[#6D55A1]"
                  : "bg-[#FFF9F3] border-[#EBD5D9] text-[#542F62] hover:border-[#D8869D]"
              }`}
            >
              <div className="text-2xl">{category.emoji}</div>
              <p className="font-bold mt-2 text-xs leading-snug">{category.name}</p>
            </button>
          ))}
        </div>
      </section>

      {/* ITEMS */}
      <section id="browse" className="max-w-7xl mx-auto px-6 py-20">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <p className="text-[#AF68A2] text-xs font-black tracking-[0.2em] uppercase">
              FROM YOUR CAMPUS COMMUNITY
            </p>

            <h2 className="text-3xl font-black text-[#542F62] mt-3">
              Recently Shared
            </h2>

            <p className="text-[#6D5578] mt-2">
              Click any item to view details, make an offer, or request it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {savedListings.length === 0 && (
              <button
                type="button"
                onClick={handleLoadDemo}
                disabled={loadingDemo}
                className="rounded-xl border border-[#D8869D] bg-[#FFF9F3] px-4 py-2 text-xs font-bold text-[#542F62] hover:bg-[#F6E1E9] transition disabled:opacity-60"
              >
                {loadingDemo ? "Loading..." : "✨ Load Sample Demo Data"}
              </button>
            )}

            <span className="text-sm font-bold text-[#6D55A1]">
              {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"} found
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-9">
          {filteredItems.map((item) => {
            const isOwner = getIsOwner(item);
            const isUnavailable = item.status === "Unavailable";

            return (
              <article
                key={item.id}
                className="bg-[#FFF9F3] rounded-2xl border border-[#EBD5D9] overflow-hidden hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
              >
                {/* ITEM IMAGE */}
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`${item.color || "bg-[#F5EDF5]"} h-48 w-full flex items-center justify-center overflow-hidden relative text-left cursor-pointer`}
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-7xl">{item.emoji || "📦"}</div>
                  )}

                  {isUnavailable && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#542F62] px-3 py-1 text-[11px] font-bold text-white shadow">
                      Unavailable
                    </span>
                  )}

                  {!isUnavailable && item.bidding && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#FFF0D9] px-3 py-1 text-[11px] font-bold text-[#8A5A12] shadow-sm">
                      💬 Offers Open
                    </span>
                  )}
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-bold text-[#8A4E82]">
                      {item.category}
                    </span>

                    <span className="text-[11px] bg-[#F6E1E9] text-[#542F62] px-3 py-1 rounded-full font-bold">
                      {item.mode}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="text-left font-extrabold text-lg mt-3 text-[#542F62] hover:text-[#AF68A2] transition cursor-pointer"
                  >
                    {item.name}
                  </button>

                  <p className="text-sm text-[#765B83] mt-2">
                    {item.condition} · By {item.owner}
                  </p>

                  <div className="border-t border-[#EBD5D9] mt-auto pt-4 flex justify-between items-center gap-2">
                    <span className="font-black text-[#542F62]">
                      {item.price}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="border border-[#D9C2D8] text-[#542F62] px-3 py-2 rounded-lg text-xs font-bold hover:bg-[#F6E1E9] transition"
                      >
                        Details
                      </button>

                      {isOwner ? (
                        <Link
                          href="/dashboard"
                          className="bg-[#F6E1E9] text-[#542F62] px-3 py-2 rounded-lg text-xs font-bold hover:bg-[#EAD1DC] transition"
                        >
                          Your Listing
                        </Link>
                      ) : isUnavailable ? (
                        <span className="bg-[#EFE7EF] text-[#765B83] px-3 py-2 rounded-lg text-xs font-bold">
                          Borrowed
                        </span>
                      ) : (
                        <Link
                          href={getRequestHref(item)}
                          className="bg-[#542F62] text-white px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-[#3E214B] transition"
                        >
                          {item.bidding ? "Offer / Request" : "Request"}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-16 bg-[#FFF9F3] rounded-2xl mt-8 border border-[#EBD5D9]">
            <div className="text-5xl">🔍</div>
            <h3 className="font-bold text-xl mt-4 text-[#542F62]">
              No items found
            </h3>
            <p className="text-[#765B83] mt-2">
              Try another search or category, or post a wanted request below.
            </p>
          </div>
        )}
      </section>

      {/* WANTED / LOOKING FOR */}
      <div id="wanted">
        <WantedRequestsSection />
      </div>

      {/* BIDDING FEATURE */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-[#AF68A2] to-[#D8869D] text-white p-9 md:p-14 relative">
          <div className="absolute -right-10 -bottom-28 w-80 h-80 border border-white/20 rounded-full" />

          <div className="relative max-w-2xl">
            <span className="text-xs font-black tracking-[0.2em] text-white/90">
              SOMETHING DIFFERENT
            </span>

            <h2 className="text-3xl md:text-4xl font-black mt-4">
              Got your eye on something?
            </h2>

            <p className="mt-4 text-white/90 leading-7">
              Make an offer! For items marked <strong>Offers Open</strong>,
              students can submit their own price or exchange offer right inside
              the request form.
            </p>

            <Link
              href="/list"
              className="inline-block mt-7 bg-[#542F62] text-white px-7 py-3.5 rounded-xl font-bold hover:bg-[#42234F] transition"
            >
              Start Sharing →
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-[#FFF9F3] border-y border-[#EBD5D9] py-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[#8A4E82] text-xs font-black tracking-[0.2em]">
            SIMPLE. SOCIAL. SUSTAINABLE.
          </p>

          <h2 className="text-3xl md:text-4xl font-black text-[#542F62] mt-3">
            Sharing made simple.
          </h2>

          <p className="text-[#6D5578] mt-4">
            Three simple steps to make more of what you already have.
          </p>

          <div className="grid md:grid-cols-3 gap-10 mt-14">
            {[
              {
                icon: "🔍",
                title: "01. Discover",
                description: "Find resources shared by students on your campus.",
              },
              {
                icon: "🤝",
                title: "02. Connect",
                description: "Request an item or submit an optional offer.",
              },
              {
                icon: "♻️",
                title: "03. Reuse",
                description: "Share resources, save money and reduce waste.",
              },
            ].map((step) => (
              <div
                key={step.title}
                className="bg-[#F9E5D5] rounded-2xl p-9 border border-[#EBD5D9]"
              >
                <div className="text-5xl">{step.icon}</div>

                <h3 className="font-black text-xl mt-5 text-[#542F62]">
                  {step.title}
                </h3>

                <p className="text-[#6D5578] mt-3 leading-7">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#542F62] text-white py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between gap-8">
            <div>
              <h2 className="text-3xl font-black">
                Share<span className="text-[#F3A09A]">Shelf.</span>
              </h2>

              <p className="text-[#E8C8DE] mt-3">
                Your campus. Your community.
              </p>

              <p className="text-[#E8C8DE] text-sm mt-2">
                Share more. Buy less.
              </p>
            </div>

            <div className="flex flex-wrap gap-8 text-sm text-[#E8C8DE]">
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

          <div className="border-t border-white/20 mt-9 pt-6 text-xs text-[#E8C8DE]">
            © 2026 ShareShelf. Built for students, by students.
          </div>
        </div>
      </footer>

      {/* ITEM DETAIL MODAL */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#542F62]/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#EBD5D9] bg-[#FFF9F3] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`${selectedItem.color || "bg-[#F5EDF5]"} relative flex h-56 items-center justify-center overflow-hidden`}
            >
              {selectedItem.image ? (
                <img
                  src={selectedItem.image}
                  alt={selectedItem.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-8xl">{selectedItem.emoji || "📦"}</div>
              )}

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close item details"
                className="absolute top-4 right-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-black text-[#542F62] shadow hover:bg-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F3E4F2] px-3 py-1 text-xs font-bold text-[#542F62]">
                  {selectedItem.category}
                </span>
                <span className="rounded-full bg-[#F6E1E9] px-3 py-1 text-xs font-bold text-[#6D55A1]">
                  {selectedItem.mode}
                </span>
                <span className="rounded-full bg-[#FFF0D9] px-3 py-1 text-xs font-bold text-[#8A5A12]">
                  {selectedItem.condition}
                </span>
                {selectedItem.status === "Unavailable" && (
                  <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                    Currently Unavailable
                  </span>
                )}
              </div>

              <h3 className="mt-4 text-2xl font-black text-[#542F62]">
                {selectedItem.name}
              </h3>

              <p className="mt-1 text-sm text-[#765B83]">
                Shared by <strong>{selectedItem.owner}</strong>
              </p>

              <p className="mt-4 text-sm leading-6 text-[#542F62]">
                {selectedItem.description || "No description provided."}
              </p>

              {selectedItem.bidding && selectedItem.status !== "Unavailable" && (
                <div className="mt-4 rounded-xl bg-[#FCE9E8] p-3 text-xs font-bold text-[#542F62]">
                  💬 Offers / bidding enabled — you can propose your own price
                  or exchange offer when requesting.
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-[#EBD5D9] pt-5">
                <div>
                  <p className="text-xs text-[#765B83]">Listing Price</p>
                  <p className="text-xl font-black text-[#542F62]">
                    {selectedItem.price}
                  </p>
                </div>

                {getIsOwner(selectedItem) ? (
                  <Link
                    href="/dashboard"
                    className="rounded-xl bg-[#F6E1E9] px-5 py-3 text-sm font-bold text-[#542F62] hover:bg-[#EAD1DC]"
                  >
                    Manage in Dashboard
                  </Link>
                ) : selectedItem.status === "Unavailable" ? (
                  <span className="rounded-xl bg-[#EFE7EF] px-5 py-3 text-sm font-bold text-[#765B83]">
                    Currently Borrowed
                  </span>
                ) : (
                  <Link
                    href={getRequestHref(selectedItem)}
                    className="rounded-xl bg-[#542F62] px-6 py-3 text-sm font-bold text-white hover:bg-[#3E214B]"
                  >
                    {selectedItem.bidding ? "Make Offer / Request" : "Request Item"}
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
