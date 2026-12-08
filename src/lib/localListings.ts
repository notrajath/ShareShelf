import {
  notifyStorageChange,
  readCachedJson,
  useLocalStorageValue,
} from "@/lib/localStoreSync";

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
  contact?: string;
  image?: string;
  bidding: boolean;
  status?: "Available" | "Unavailable";
  createdAt: string;
};

const LISTINGS_KEY = "shareshelf-listings";
const EMPTY_LISTINGS: LocalListing[] = [];

export function getListings(): LocalListing[] {
  return readCachedJson<LocalListing[]>(LISTINGS_KEY, EMPTY_LISTINGS);
}

export function useListings(): LocalListing[] {
  return useLocalStorageValue<LocalListing[]>(LISTINGS_KEY, EMPTY_LISTINGS);
}

export function saveListing(listing: LocalListing) {
  const listings = getListings();

  localStorage.setItem(
    LISTINGS_KEY,
    JSON.stringify([{ status: "Available", ...listing }, ...listings])
  );
  notifyStorageChange();
}

export function updateListing(
  id: string,
  updates: Partial<Omit<LocalListing, "id" | "ownerId" | "ownerEmail" | "createdAt">>
) {
  const listings = getListings().map((listing) =>
    listing.id === id ? { ...listing, ...updates } : listing
  );

  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
  notifyStorageChange();
}

export function deleteListing(id: string) {
  const listings = getListings().filter((listing) => listing.id !== id);

  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
  notifyStorageChange();
}