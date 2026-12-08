"use client";

import { useEffect, useState } from "react";
import { saveWantedRequest } from "@/lib/localWantedRequests";

export default function WantedPage() {
  const [user, setUser] = useState<any>(null);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Academics");
  const [type, setType] = useState<"Borrow" | "Buy" | "Exchange" | "Free">(
    "Borrow"
  );
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("shareshelf-user");
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      alert("Please log in before posting a request.");
      window.location.href = "/login";
      return;
    }

    if (!itemName.trim() || !description.trim()) {
      alert("Please fill in the item name and description.");
      return;
    }

    saveWantedRequest({
      id: Date.now().toString(),
      itemName,
      category,
      type,
      description,
      deadline,
      requesterName: user.name || "ShareShelf Member",
      requesterEmail: user.email || "",
      requesterId: user.id || "",
      status: "Open",
      createdAt: new Date().toISOString(),
    });

    alert("Your request has been posted!");

    window.location.href = "/";
  }

  return (
    <main className="min-h-screen bg-[#FFF9F3] px-5 py-10 text-[#542F62]">
      <div className="mx-auto max-w-2xl">
        <a href="/" className="text-sm font-bold hover:text-[#AF68A2]">
          ← Back to ShareShelf
        </a>

        <div className="mt-6 rounded-3xl border border-[#EADDE8] bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-7">
            <div className="text-4xl">🔎</div>

            <h1 className="mt-3 text-3xl font-extrabold">
              Post a Request
            </h1>

            <p className="mt-2 text-sm leading-6 text-[#8A7192]">
              Can't find what you need? Tell the campus community what
              you're looking for.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold">
                What item are you looking for? *
              </label>

              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Scientific Calculator"
                className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2] focus:ring-2 focus:ring-[#AF68A2]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Category
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
              >
                <option>Academics</option>
                <option>Electronics</option>
                <option>Clothing</option>
                <option>Sports</option>
                <option>Hostel Essentials</option>
                <option>Furniture</option>
                <option>Accessories</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                What are you looking to do?
              </label>

              <div className="grid grid-cols-2 gap-3">
                {(["Borrow", "Buy", "Exchange", "Free"] as const).map(
                  (option) => (
                    <button
                      type="button"
                      key={option}
                      onClick={() => setType(option)}
                      className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                        type === option
                          ? "border-[#542F62] bg-[#542F62] text-white"
                          : "border-[#DCCBDD] bg-[#FFFCFA] text-[#765B83] hover:bg-[#F3E4F2]"
                      }`}
                    >
                      {option === "Borrow" && "🤝 "}
                      {option === "Buy" && "💰 "}
                      {option === "Exchange" && "🔄 "}
                      {option === "Free" && "🎁 "}
                      {option}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Additional Details *
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Describe what you need, why you need it, and any specific requirements..."
                className="w-full resize-y rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2] focus:ring-2 focus:ring-[#AF68A2]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Needed by (optional)
              </label>

              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-[#DCCBDD] bg-[#FFFCFA] px-4 py-3 text-[#542F62] outline-none focus:border-[#AF68A2]"
              />
            </div>

            <div className="rounded-xl bg-[#F3E4F2] p-4 text-sm leading-6 text-[#76518D]">
              <strong>📣 Your request will be visible on ShareShelf.</strong>
              <br />
              Other students who have the item can contact you using your
              account email.
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#542F62] px-5 py-4 font-bold text-white transition hover:bg-[#3E214B]"
            >
              Post My Request
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}