"use client";

import { useEffect, useState } from "react";
import { getListings } from "@/lib/localListings";
import WantedRequestsSection from "@/components/WantedRequestsSection";

const sampleItems = [
  {
    id: 1,
    name: "Engineering Mathematics",
    category: "Books",
    price: "₹20 / day",
    owner: "Rahul S.",
    condition: "Like New",
    emoji: "📚",
    color: "bg-[#F6E1E9]",
    mode: "Borrow",
  },
  {
    id: 2,
    name: "Scientific Calculator",
    category: "Electronics",
    price: "₹15 / day",
    owner: "Ananya R.",
    condition: "Good",
    emoji: "🧮",
    color: "bg-[#FBE7D7]",
    mode: "Borrow",
  },
  {
    id: 3,
    name: "Cricket Bat",
    category: "Sports",
    price: "₹30 / day",
    owner: "Arjun K.",
    condition: "Good",
    emoji: "🏏",
    color: "bg-[#EAE0F2]",
    mode: "Rent",
  },
  {
    id: 4,
    name: "Drawing Instruments",
    category: "Stationery",
    price: "₹10 / day",
    owner: "Priya M.",
    condition: "Like New",
    emoji: "📐",
    color: "bg-[#FCE9E8]",
    mode: "Exchange",
  },
];

const categories = [
  { name: "All Items", emoji: "✨" },
  { name: "Books", emoji: "📚" },
  { name: "Electronics", emoji: "💻" },
  { name: "Sports", emoji: "⚽" },
  { name: "Stationery", emoji: "✏️" },
  { name: "Other", emoji: "🎒" },
];

export default function Home() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [savedItems, setSavedItems] = useState<any[]>([]);

  useEffect(() => {
  setSavedItems(getListings());

  const savedUser = localStorage.getItem("shareshelf-user");

  if (savedUser) {
    setCurrentUser(JSON.parse(savedUser));
  }
}, []);

  const items = [...savedItems, ...sampleItems];

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All Items" ||
      item.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-[#F9E5D5] text-[#542F62] font-sans">

     {/* NAVIGATION */}
<nav className="bg-[#FFF9F3] border-b border-[#EBD5D9] sticky top-0 z-50">
  <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">

    <a href="/" className="text-2xl font-black tracking-tight text-[#542F62]">
      Share<span className="text-[#AF68A2]">Shelf.</span>
    </a>

    <div className="hidden md:flex gap-9 text-sm font-semibold text-[#6D55A1]">
      <a href="/" className="text-[#AF68A2]">Home</a>
      <a href="#browse" className="hover:text-[#D8869D]">Browse Items</a>
      <a href="#how" className="hover:text-[#D8869D]">How It Works</a>
    </div>

    <div className="flex items-center gap-3">
      {currentUser ? (
        <>
          <a
            href="/dashboard"
            className="hidden sm:block cursor-pointer font-semibold text-[#542F62] hover:text-[#AF68A2] transition"
          >
            Hi, {currentUser.name}
          </a>

          <button
            onClick={() => {
              localStorage.removeItem("shareshelf-user");
              setCurrentUser(null);
            }}
            className="px-4 py-2 text-sm font-bold text-[#542F62] hover:text-[#AF68A2] transition"
          >
            Log Out
          </button>
        </>
      ) : (
        <a
          href="/login"
          className="px-4 py-2 text-sm font-bold text-[#542F62] hover:text-[#AF68A2] transition"
        >
          Log In
        </a>
      )}

      <a
        href="/list"
        className="bg-[#6D55A1] text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-[#542F62] transition"
      >
        + List an Item
      </a>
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

              <a
                href="/list"
                className="bg-white/15 border border-white/50 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/25 transition backdrop-blur-sm"
              >
                Start Sharing
              </a>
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
            className="flex-1 min-w-0 bg-transparent px-2 py-4 outline-none text-sm text-[#542F62] placeholder:text-[#A58C9F]"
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

          <p className="text-[#856B83] mt-2">
            Everything you need for everyday campus life.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mt-8">
          {categories.map((category) => (
            <button
              key={category.name}
              onClick={() => {
                setActiveCategory(category.name);
                document.getElementById("browse")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className={`rounded-2xl p-5 text-center border transition hover:-translate-y-1 hover:shadow-md ${
                activeCategory === category.name
                  ? "bg-[#6D55A1] text-white border-[#6D55A1]"
                  : "bg-[#FFF9F3] border-[#EBD5D9] text-[#542F62] hover:border-[#D8869D]"
              }`}
            >
              <div className="text-3xl">{category.emoji}</div>
              <p className="font-bold mt-3 text-sm">{category.name}</p>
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

            <p className="text-[#856B83] mt-2">
              Discover useful finds from fellow students.
            </p>
          </div>

          <span className="text-sm font-bold text-[#AF68A2]">
            {filteredItems.length} items found
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-9">

          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-[#FFF9F3] rounded-2xl border border-[#EBD5D9] overflow-hidden hover:shadow-xl hover:-translate-y-1 transition duration-300"
            >

              {/* ITEM IMAGE */}
              <div className={`${item.color || "bg-[#F5EDF5]"} h-48 flex items-center justify-center overflow-hidden`}>
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-7xl">
                    {item.emoji || "📦"}
                  </div>
                )}
              </div>

              <div className="p-5">

                <div className="flex justify-between items-center gap-2">
                  <span className="text-xs font-bold text-[#AF68A2]">
                    {item.category}
                  </span>

                  <span className="text-[10px] bg-[#F6E1E9] text-[#6D55A1] px-3 py-1 rounded-full font-bold">
                    {item.mode}
                  </span>
                </div>

                <h3 className="font-extrabold text-lg mt-3 text-[#542F62]">
                  {item.name}
                </h3>

                <p className="text-sm text-[#987E91] mt-2">
                  {item.condition} · By {item.owner}
                </p>

                <div className="border-t border-[#EBD5D9] mt-5 pt-4 flex justify-between items-center gap-2">

                  <span className="font-black text-[#542F62]">
                    {item.price}
                  </span>

                  {(() =>  {
  const isOwner =
    item.ownerId === currentUser?.id ||
    item.userId === currentUser?.id ||
    item.createdBy === currentUser?.id ||
    item.ownerEmail === currentUser?.email;

  return isOwner ? (
    <span className="bg-[#F6E1E9] text-[#542F62] px-4 py-2.5 rounded-lg text-sm font-bold">
      Your Listing
    </span>
  ) : (
    <a
      href={`/request?item=${encodeURIComponent(item.name)}`}
      className="bg-[#542F62] text-white px-4 py-2.5 rounded-lg text-sm font-bold hover:bg-[#3E214B] transition"
    >
      Request
    </a>
  );
})()}
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-16 bg-[#FFF9F3] rounded-2xl mt-8">
            <div className="text-5xl">🔍</div>
            <h3 className="font-bold text-xl mt-4 text-[#542F62]">
              No items found
            </h3>
            <p className="text-[#987E91] mt-2">
              Try another search or category.
            </p>
          </div>
        )}
      </section>

      {/* BIDDING FEATURE */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-[#AF68A2] to-[#D8869D] text-white p-9 md:p-14 relative">

          <div className="absolute -right-10 -bottom-28 w-80 h-80 border border-white/20 rounded-full" />

          <div className="relative max-w-2xl">
            <span className="text-xs font-black tracking-[0.2em] text-white/80">
              SOMETHING DIFFERENT
            </span>

            <h2 className="text-3xl md:text-4xl font-black mt-4">
              Got your eye on something?
            </h2>

            <p className="mt-4 text-white/90 leading-7">
              Make an offer! For selected listings, students can submit
              their own price or exchange offers. The owner gets to
              choose the offer that works best.
            </p>

            <a
              href="/list"
              className="inline-block mt-7 bg-[#542F62] text-white px-7 py-3.5 rounded-xl font-bold hover:bg-[#42234F] transition"
            >
              Start Sharing →
            </a>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-[#FFF9F3] border-y border-[#EBD5D9] py-20">
        <div className="max-w-7xl mx-auto px-6 text-center">

          <p className="text-[#AF68A2] text-xs font-black tracking-[0.2em]">
            SIMPLE. SOCIAL. SUSTAINABLE.
          </p>

          <h2 className="text-3xl md:text-4xl font-black text-[#542F62] mt-3">
            Sharing made simple.
          </h2>

          <p className="text-[#856B83] mt-4">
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

                <p className="text-[#856B83] mt-3 leading-7">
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

            <div className="flex gap-8 text-sm text-[#E8C8DE]">
              <a href="/" className="hover:text-white">Home</a>
              <a href="#browse" className="hover:text-white">Browse</a>
              <a href="#how" className="hover:text-white">About</a>
              <a href="/list" className="hover:text-white">List an Item</a>
            </div>
          </div>

          <div className="border-t border-white/20 mt-9 pt-6 text-xs text-[#D8B8D5]">
            © 2026 ShareShelf. Built for students, by students.
          </div>
        </div>
      </footer>

        <WantedRequestsSection />

    </main>
  );
}