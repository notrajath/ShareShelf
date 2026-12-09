export const CATEGORY_IMAGE_MAP: Record<string, string> = {
  Books: "/images/cat-books.jpg",
  Electronics: "/images/cat-electronics.jpg",
  Stationery: "/images/cat-stationery.jpg",
  Sports: "/images/cat-sports.jpg",
  Fashion: "/images/cat-fashion.jpg",
  "Hostel Essentials": "/images/cat-hostel.jpg",
  "Tools & Equipment": "/images/cat-tools.jpg",
  Other: "/images/cat-other.jpg",
};

export function getListingFallbackImage(category: string): string {
  return CATEGORY_IMAGE_MAP[category] || "/images/cat-other.jpg";
}
