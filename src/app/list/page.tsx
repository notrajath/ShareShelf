"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuthUser } from "@/lib/useAuthUser";
import { createListing } from "@/lib/marketplace";
import { uploadListingImage } from "@/lib/storage";
import { getListingFallbackImage } from "@/lib/categoryVisuals";
import ThemeSwitcher from "@/components/ThemeSwitcher";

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
  const [rentBasis, setRentBasis] = useState<"day" | "fixed">("day");
  const [quantity, setQuantity] = useState("1");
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

      const isPerDayPrice =
        sharingType === "Borrow" ||
        (sharingType === "Rent" && rentBasis === "day");

      const formattedPrice = price
        ? isPerDayPrice
          ? `₹${price} / day`
          : `₹${price}`
        : sharingType === "Giveaway"
        ? "Free"
        : "Price negotiable";

      const parsedQty = Math.max(1, Math.floor(Number(quantity) || 1));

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
        quantity: parsedQty,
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
    setRentBasis("day");
    setQuantity("1");
    setBidding(false);
    setContact("");
    setImageFile(null);
    setImagePreview("");
    setError("");
    setSubmitted(false);
  }

  const inputStyle =
    "w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-4 py-3 text-[var(--text-strong)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-highlight)]";

  const labelStyle = "block text-sm font-bold text-[var(--text-strong)] mb-2";

  return (
    <main className="min-h-screen bg-[var(--bg-page-alt)] px-5 py-10 transition-colors duration-300">
      <nav className="max-w-7xl mx-auto flex justify-between items-center gap-3 mb-10">
        <Link href="/" className="text-2xl font-black text-[var(--text-main)]">
          Share<span className="text-[var(--accent-highlight)]">Shelf.</span>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeSwitcher />
          <Link
            href="/"
            className="text-sm font-bold text-[var(--text-main)] hover:text-[var(--accent-highlight)]"
          >
            ← Back to Home
          </Link>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.5fr_1fr] gap-8">
        <section>
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-widest text-[var(--text-accent)]">
              Share with your campus
            </p>

            <h1 className="text-3xl md:text-4xl font-black text-[var(--text-main)] mt-2">
              List an Item
            </h1>

            <p className="text-[var(--text-muted)] mt-3">
              Give something you own a second life by sharing it with another student.
            </p>
          </div>

          <div className="bg-[var(--bg-card)] border border-[var(--border-soft)] rounded-3xl p-6 md:p-8 shadow-sm">
            {submitted ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-5">🎉</div>

                <h2 className="text-2xl font-black text-[var(--text-main)]">
                  Item listed successfully!
                </h2>

                <p className="text-[var(--text-muted)] mt-3">
                  Your item is now live on ShareShelf for students across campus.
                </p>

                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/"
                    className="inline-block bg-[var(--accent-primary)] text-white px-6 py-3 rounded-xl font-bold hover:opacity-90"
                  >
                    View Homepage
                  </Link>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-block border border-[var(--border-input)] text-[var(--text-main)] px-6 py-3 rounded-xl font-bold hover:bg-[var(--bg-soft)]"
                  >
                    List Another Item
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {!authLoading && !user && (
                  <div className="rounded-xl bg-[var(--bg-warm-tint)] border border-[var(--border-soft)] p-4 text-sm text-[var(--text-main)]">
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

                  <label className="block cursor-pointer border-2 border-dashed border-[var(--border-input)] rounded-2xl p-6 text-center bg-[var(--bg-page-alt)] hover:bg-[var(--bg-soft)] transition">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Item preview"
                        className="max-h-64 mx-auto rounded-xl object-contain"
                      />
                    ) : (
                      <>
                        <div className="text-4xl mb-3">📷</div>
                        <p className="font-bold text-[var(--text-main)]">
                          Upload an item photo
                        </p>
                        <p className="text-sm text-[var(--text-muted)] mt-1">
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
                            ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                            : "bg-[var(--bg-card)] text-[var(--text-strong)] border-[var(--border-input)] hover:bg-[var(--bg-soft)]"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RENT PRICING BASIS */}
                {sharingType === "Rent" && (
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-soft)] p-4">
                    <label className={labelStyle}>Rent Pricing Basis</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRentBasis("day")}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                          rentBasis === "day"
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-strong)]"
                        }`}
                      >
                        Per Day (₹ / day)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRentBasis("fixed")}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                          rentBasis === "fixed"
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-input)] bg-[var(--bg-card)] text-[var(--text-strong)]"
                        }`}
                      >
                        Fixed Rate (₹)
                      </button>
                    </div>
                  </div>
                )}

                {/* PRICE & QUANTITY */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelStyle}>
                      {sharingType === "Rent" && rentBasis === "day"
                        ? "Rent Rate (₹ per day)"
                        : "Price (₹)"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder={
                        sharingType === "Giveaway"
                          ? "Free"
                          : sharingType === "Rent" && rentBasis === "day"
                          ? "e.g. 50 per day"
                          : "Enter amount"
                      }
                      className={inputStyle}
                    />
                  </div>

                  <div>
                    <label className={labelStyle}>
                      Quantity (optional)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="1"
                      className={inputStyle}
                    />
                  </div>
                </div>

                {/* BIDDING */}
                <div className="bg-[var(--bg-soft)] rounded-2xl p-5">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bidding}
                      onChange={(e) => setBidding(e.target.checked)}
                      className="mt-1 accent-[var(--accent-primary)]"
                    />

                    <div>
                      <p className="font-bold text-[var(--text-main)]">
                        Enable live auction bidding
                      </p>

                      <p className="text-sm text-[var(--text-muted)] mt-1">
                        Let interested students compete by raising the bid (+₹5, +₹10, +₹20).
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
                  <p className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm font-semibold">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!user || submitting}
                  className="w-full bg-[var(--accent-primary)] text-white py-4 rounded-xl font-bold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "Publishing..." : "Publish Listing"}
                </button>
              </form>
            )}
          </div>
        </section>

        {/* PREVIEW */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="bg-[var(--bg-card)] border border-[var(--border-soft)] rounded-3xl overflow-hidden shadow-sm">
            <div
              className="text-white p-5"
              style={{ background: "var(--dashboard-gradient)" }}
            >
              <h2 className="font-black text-xl">Live Preview</h2>
              <p className="text-white/85 text-sm mt-1">
                Preview your item
              </p>
            </div>

            <div className="p-5">
              <div className="h-56 bg-[var(--bg-soft)] rounded-2xl flex items-center justify-center overflow-hidden">
                <img
                  src={
                    imagePreview ||
                    getListingFallbackImage(category || "Other")
                  }
                  alt={itemName || "Preview"}
                  className="w-full h-full object-cover"
                />
              </div>

              <span className="inline-block mt-4 bg-[var(--bg-soft)] text-[var(--text-main)] text-xs font-bold px-3 py-1 rounded-full">
                {category || "Category"}
              </span>

              <h3 className="text-xl font-black text-[var(--text-main)] mt-3">
                {itemName || "Your Item Name"}
              </h3>

              <p className="text-[var(--text-muted)] text-sm mt-2">
                {description || "Your description will appear here."}
              </p>

              <div className="flex justify-between items-center mt-5">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Sharing Type</p>
                  <p className="font-bold text-[var(--text-strong)]">{sharingType}</p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-[var(--text-muted)]">Price</p>
                  <p className="font-black text-[var(--text-main)]">
                    {price
                      ? sharingType === "Borrow" ||
                        (sharingType === "Rent" && rentBasis === "day")
                        ? `₹${price} / day`
                        : `₹${price}`
                      : sharingType === "Giveaway"
                      ? "Free"
                      : "Not set"}
                  </p>
                </div>
              </div>

              {Number(quantity) > 1 && (
                <p className="mt-3 text-xs font-bold text-emerald-700">
                  Quantity available: {Math.floor(Number(quantity))}
                </p>
              )}

              {bidding && (
                <div className="mt-4 bg-[var(--bg-warm-tint)] text-[var(--text-main)] p-3 rounded-xl text-sm font-bold">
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
        <main className="min-h-screen bg-[var(--bg-page-alt)] flex items-center justify-center p-6 text-[var(--text-main)] font-bold">
          Loading listing form...
        </main>
      }
    >
      <ListItemFormContent />
    </Suspense>
  );
}
