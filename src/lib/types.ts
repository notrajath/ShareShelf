export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type Listing = {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  name: string;
  category: string;
  description: string;
  condition: string;
  mode: string;
  price: string;
  contact: string;
  imageUrl?: string | null;
  quantity: number;
  bidding: boolean;
  status: "Available" | "Reserved" | "Unavailable";
  reservedAt?: string | null;
  soldAt?: string | null;
  createdAt: string;
};

export type ItemRequest = {
  id: string;
  listingId: string | null;
  itemName: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerContact?: string | null;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  duration: string;
  offerAmount?: string | null;
  message: string;
  status: "Pending" | "Accepted" | "Rejected";
  acceptedAt?: string | null;
  createdAt: string;
};

export type RequestMessage = {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
};

export type ListingBid = {
  id: string;
  listingId: string;
  bidderId: string;
  bidderName: string;
  bidderEmail: string;
  amount: number;
  createdAt: string;
};

export type WantedRequest = {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  itemName: string;
  category: string;
  type: "Borrow" | "Buy" | "Exchange" | "Free";
  description: string;
  deadline: string;
  status: "Open" | "Fulfilled";
  createdAt: string;
};

export type WantedMessage = {
  id: string;
  wantedId: string | null;
  wantedItemName: string;
  posterId: string;
  posterName: string;
  helperId: string;
  helperName: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
};
