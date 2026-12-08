export type LocalListing = {
  id: string;
  name: string;
  category: string;
  description: string;
  condition: string;
  price: string;
  owner: string;
  ownerId: string;
  ownerEmail: string;
  mode: string;
  image?: string;
  bidding: boolean;
  createdAt: string;
};

const LISTINGS_KEY = "shareshelf-listings";

export function getListings(): LocalListing[] {
  if (typeof window === "undefined") return [];

  return JSON.parse(localStorage.getItem(LISTINGS_KEY) || "[]");
}

export function saveListing(listing: LocalListing) {
  const listings = getListings();

  localStorage.setItem(
    LISTINGS_KEY,
    JSON.stringify([listing, ...listings])
  );
}

export function deleteListing(id: string) {
  const listings = getListings().filter((listing) => listing.id !== id);

  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}