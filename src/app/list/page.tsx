"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuthUser } from "@/lib/useAuthUser";
import { createListing } from "@/lib/marketplace";
import { uploadListingImage } from "@/lib/storage";

const VALID_MODES = ["Borrow", "Rent", "Sell", "Exchange", "Giveaway"];

function ListItemFormContent() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuthUser();

  const prefillItem = searchParams.get("item") || "";
  const prefillCategory = searchParams.get("category") || "";
  const prefillModeParam = searchParams.get("mode") || "";
  const prefillMode = VALID_MODES.includes(prefillModeParam)
    ? prefillModeParam
    : "Borrow";

  const [itemName, setItemName] = useState(prefillItem);
  const [category, setCategory] = useState(prefillCategory);
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("");
  const [sharingType, setSharingType] = useState(prefillMode);
  const [price, setPrice] = useState("");
  const [bidding, setBidding] = useState(false);
  const [contact, setContact] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Please log in before publishing a listing.");
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (imageFile) {
        imageUrl = await uploadListingImage(imageFile, user.id);
      }

      const formattedPrice = price
        ? sharingType === "Borrow"
          ? `₹${price} / day`
          : `₹${price}`
        : sharingType === "Giveaway"
        ? "Free"
        : "Price negotiable";

      await createListing({
        ownerId: user.id,
        ownerName: user.name,
        ownerEmail: user.email,
        name: itemName.trim(),
        category,
        description: description.trim(),
        condition,
        mode: sharingType,
        price: formattedPrice,
        contact: contact.trim(),
        imageUrl,
        bidding,
      });

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to publish listing. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setItemName("");
    setCategory("");
    setDescription("");
    setCondition("");
    setSharingType("Borrow");
    setPrice("");
    setBidding(false);
    setContact("");
    setImageFile(null);
    setImagePreview("");
    setError("");
    setSubmitted(false);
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
                  Your item is now live on ShareShelf for students across campus.
                </p>

                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/"
                    className="inline-block bg-[#542F62] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#3E214B]"
                  >
                    View Homepage
                  </Link>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-block border border-[#D9C6D8] text-[#542F62] px-6 py-3 rounded-xl font-bold hover:bg-[#F5EDF5]"
                  >
                    List Another Item
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {!authLoading && !user && (
                  <div className="rounded-xl bg-[#FCE9E8] border border-[#E8B8B8] p-4 text-sm text-[#542F62]">
                    You&apos;re not logged in yet. Please{" "}
                    <Link href="/login" className="font-bold underline">
                      log in or sign up
                    </Link>{" "}
                    before publishing so your listing appears in your dashboard.
                  </div>
                )}

                {/* PHOTO */}
                <div>
                  <label className={labelStyle}>Item Photo (max 5 MB)</label>

                  <label className="block cursor-pointer border-2 border-dashed border-[#D9C6D8] rounded-2xl p-6 text-center bg-[#FFF9F3] hover:bg-[#F5EDF5] transition">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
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
                    {VALID_MODES.map((type) => (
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
                    ))}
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
                  <label className={labelStyle}>Pickup / Contact Information</label>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Hostel block, phone, or preferred pickup info (shown only after you accept)"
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
                  disabled={!user || submitting}
                  className="w-full bg-[#542F62] text-white py-4 rounded-xl font-bold hover:bg-[#3E214B] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "Publishing..." : "Publish Listing"}
                </button>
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
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt={itemName || "Preview"}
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

export default function ListItemPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6 text-[#542F62] font-bold">
          Loading listing form...
        </main>
      }
    >
      <ListItemFormContent />
    </Suspense>
  );
}
