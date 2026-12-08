"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/localAuth";
import { saveListing } from "@/lib/localListings";

export default function ListItemPage() {
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("");
  const [sharingType, setSharingType] = useState("Borrow");
  const [price, setPrice] = useState("");
  const [bidding, setBidding] = useState(false);
  const [contact, setContact] = useState("");
  const [image, setImage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      setImage(String(reader.result));
    };

    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const user = getCurrentUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const listing = {
      id: crypto.randomUUID(),
      name: itemName,
      category,
      description,
      condition,
      price: price
        ? sharingType === "Borrow"
          ? `₹${price} / day`
          : `₹${price}`
        : sharingType === "Giveaway"
        ? "Free"
        : "Price negotiable",
      owner: user.name,
      ownerId: user.id,
      ownerEmail: user.email,
      mode: sharingType,
      image,
      bidding,
      createdAt: new Date().toISOString(),
    };

    try {
      saveListing(listing);
      setSubmitted(true);
    } catch {
      setError("Unable to save. The image may be too large. Try a smaller image.");
    }
  }

  const inputStyle =
    "w-full rounded-xl border border-[#D9C6D8] bg-white px-4 py-3 text-[#35283A] placeholder:text-[#8A7C8D] outline-none focus:border-[#542F62] focus:ring-2 focus:ring-[#542F62]/10";

  const labelStyle = "block text-sm font-bold text-[#35283A] mb-2";

  return (
    <main className="min-h-screen bg-[#FFF9F3] px-5 py-10">
      <nav className="max-w-7xl mx-auto flex justify-between items-center mb-10">
        <Link href="/" className="text-2xl font-black text-[#542F62]">
          Share<span className="text-[#AF68A2]">Shelf.</span>
        </Link>

        <Link
          href="/"
          className="text-sm font-bold text-[#542F62] hover:text-[#8B5D91]"
        >
          ← Back to Home
        </Link>
      </nav>

      <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.5fr_1fr] gap-8">
        <section>
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-widest text-[#8B5D91]">
              Share with your campus
            </p>

            <h1 className="text-3xl md:text-4xl font-black text-[#542F62] mt-2">
              List an Item
            </h1>

            <p className="text-[#756879] mt-3">
              Give something you own a second life by sharing it with another student.
            </p>
          </div>

          <div className="bg-white border border-[#E8D9E5] rounded-3xl p-6 md:p-8 shadow-sm">
            {submitted ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-5">🎉</div>

                <h2 className="text-2xl font-black text-[#542F62]">
                  Item listed successfully!
                </h2>

                <p className="text-[#756879] mt-3">
                  Your item has been saved and is ready to appear on ShareShelf.
                </p>

                <Link
                  href="/"
                  className="inline-block mt-7 bg-[#542F62] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#3E214B]"
                >
                  View Homepage
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* PHOTO */}
                <div>
                  <label className={labelStyle}>Item Photo</label>

                  <label className="block cursor-pointer border-2 border-dashed border-[#D9C6D8] rounded-2xl p-6 text-center bg-[#FFF9F3] hover:bg-[#F5EDF5] transition">
                    {image ? (
                      <img
                        src={image}
                        alt="Item preview"
                        className="max-h-64 mx-auto rounded-xl object-contain"
                      />
                    ) : (
                      <>
                        <div className="text-4xl mb-3">📷</div>
                        <p className="font-bold text-[#542F62]">
                          Upload an item photo
                        </p>
                        <p className="text-sm text-[#756879] mt-1">
                          Click to choose an image
                        </p>
                      </>
                    )}

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImage}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* NAME */}
                <div>
                  <label className={labelStyle}>Item Name</label>
                  <input
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Scientific Calculator"
                    required
                    className={inputStyle}
                  />
                </div>

                {/* CATEGORY */}
                <div>
                  <label className={labelStyle}>Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    className={inputStyle}
                  >
                    <option value="">Choose a category</option>
                    <option>Books</option>
                    <option>Electronics</option>
                    <option>Stationery</option>
                    <option>Sports</option>
                    <option>Fashion</option>
                    <option>Hostel Essentials</option>
                    <option>Tools & Equipment</option>
                    <option>Other</option>
                  </select>
                </div>

                {/* DESCRIPTION */}
                <div>
                  <label className={labelStyle}>Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the item and anything the borrower should know..."
                    rows={4}
                    required
                    className={`${inputStyle} resize-none`}
                  />
                </div>

                {/* CONDITION */}
                <div>
                  <label className={labelStyle}>Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    required
                    className={inputStyle}
                  >
                    <option value="">Select condition</option>
                    <option>Brand New</option>
                    <option>Like New</option>
                    <option>Good</option>
                    <option>Fair</option>
                  </select>
                </div>

                {/* TYPE */}
                <div>
                  <label className={labelStyle}>Sharing Type</label>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {["Borrow", "Rent", "Sell", "Exchange", "Giveaway"].map(
                      (type) => (
                        <button
                          type="button"
                          key={type}
                          onClick={() => setSharingType(type)}
                          className={`border rounded-xl p-4 text-left font-bold transition ${
                            sharingType === type
                              ? "bg-[#542F62] text-white border-[#542F62]"
                              : "bg-white text-[#35283A] border-[#D9C6D8] hover:bg-[#F5EDF5]"
                          }`}
                        >
                          {type}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* PRICE */}
                <div>
                  <label className={labelStyle}>Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={sharingType === "Giveaway" ? "Free" : "Enter amount"}
                    className={inputStyle}
                  />
                </div>

                {/* BIDDING */}
                <div className="bg-[#F5EDF5] rounded-2xl p-5">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bidding}
                      onChange={(e) => setBidding(e.target.checked)}
                      className="mt-1 accent-[#542F62]"
                    />

                    <div>
                      <p className="font-bold text-[#542F62]">
                        Enable offers / bidding
                      </p>

                      <p className="text-sm text-[#756879] mt-1">
                        Let interested students make an offer.
                      </p>
                    </div>
                  </label>
                </div>

                {/* CONTACT */}
                <div>
                  <label className={labelStyle}>Contact Information</label>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Phone number or preferred contact method"
                    required
                    className={inputStyle}
                  />
                </div>

                {error && (
                  <p className="bg-[#FCE9E8] text-[#8B2E3A] rounded-xl p-3 text-sm font-semibold">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full bg-[#542F62] text-white py-4 rounded-xl font-bold hover:bg-[#3E214B] transition"
                >
                  Publish Listing
                </button>

                <p className="text-center text-xs text-[#756879]">
                  Your listing will be saved in this browser.
                </p>
              </form>
            )}
          </div>
        </section>

        {/* PREVIEW */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="bg-white border border-[#E8D9E5] rounded-3xl overflow-hidden shadow-sm">
            <div className="bg-[#542F62] text-white p-5">
              <h2 className="font-black text-xl">Live Preview</h2>
              <p className="text-[#EBD9EC] text-sm mt-1">
                Preview your item
              </p>
            </div>

            <div className="p-5">
              <div className="h-56 bg-[#F5EDF5] rounded-2xl flex items-center justify-center overflow-hidden">
                {image ? (
                  <img
                    src={image}
                    alt={itemName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-6xl">📦</div>
                )}
              </div>

              <span className="inline-block mt-4 bg-[#F5EDF5] text-[#542F62] text-xs font-bold px-3 py-1 rounded-full">
                {category || "Category"}
              </span>

              <h3 className="text-xl font-black text-[#542F62] mt-3">
                {itemName || "Your Item Name"}
              </h3>

              <p className="text-[#756879] text-sm mt-2">
                {description || "Your description will appear here."}
              </p>

              <div className="flex justify-between items-center mt-5">
                <div>
                  <p className="text-xs text-[#756879]">Sharing Type</p>
                  <p className="font-bold text-[#35283A]">{sharingType}</p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-[#756879]">Price</p>
                  <p className="font-black text-[#542F62]">
                    {price ? `₹${price}` : sharingType === "Giveaway" ? "Free" : "Not set"}
                  </p>
                </div>
              </div>

              {bidding && (
                <div className="mt-4 bg-[#FCE9E8] text-[#542F62] p-3 rounded-xl text-sm font-bold">
                  💬 Offers / bidding enabled
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}