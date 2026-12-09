import { createClient } from "@/lib/supabase/client";
import type {
  ItemRequest,
  Listing,
  ListingBid,
  RequestMessage,
  WantedMessage,
  WantedRequest,
} from "@/lib/types";

export const RESERVATION_HOLD_MS = 24 * 60 * 60 * 1000; // 24 hours
export const SOLD_HOMEPAGE_GRACE_MS = 2 * 60 * 1000; // 2 minutes on homepage after confirmed sold/completed

type ListingRow = {
  id: string;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  name: string;
  category: string;
  description: string;
  condition: string;
  mode: string;
  price: string;
  contact: string;
  image_url: string | null;
  quantity: number;
  bidding: boolean;
  status: "Available" | "Reserved" | "Unavailable";
  reserved_at: string | null;
  sold_at: string | null;
  created_at: string;
};

type RequestRow = {
  id: string;
  listing_id: string | null;
  item_name: string;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  owner_contact: string | null;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  duration: string;
  offer_amount: string | null;
  message: string;
  status: "Pending" | "Accepted" | "Rejected";
  accepted_at: string | null;
  created_at: string;
};

type BidRow = {
  id: string;
  listing_id: string;
  bidder_id: string;
  bidder_name: string;
  bidder_email: string;
  amount: number | string;
  created_at: string;
};

type MessageRow = {
  id: string;
  request_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
};

type WantedRow = {
  id: string;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  item_name: string;
  category: string;
  type: "Borrow" | "Buy" | "Exchange" | "Free";
  description: string;
  deadline: string;
  status: "Open" | "Fulfilled";
  created_at: string;
};

type WantedMessageRow = {
  id: string;
  wanted_id: string | null;
  wanted_item_name: string;
  poster_id: string;
  poster_name: string;
  helper_id: string;
  helper_name: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
};

function mapListing(row: ListingRow): Listing {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    name: row.name,
    category: row.category,
    description: row.description,
    condition: row.condition,
    mode: row.mode,
    price: row.price,
    contact: row.contact,
    imageUrl: row.image_url,
    quantity: Math.max(1, Number(row.quantity ?? 1)),
    bidding: row.bidding,
    status: row.status,
    reservedAt: row.reserved_at,
    soldAt: row.sold_at,
    createdAt: row.created_at,
  };
}

function mapRequest(row: RequestRow): ItemRequest {
  return {
    id: row.id,
    listingId: row.listing_id,
    itemName: row.item_name,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerContact: row.owner_contact,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    duration: row.duration,
    offerAmount: row.offer_amount,
    message: row.message,
    status: row.status,
    acceptedAt: row.accepted_at,
    createdAt: row.created_at,
  };
}

function mapBid(row: BidRow): ListingBid {
  return {
    id: row.id,
    listingId: row.listing_id,
    bidderId: row.bidder_id,
    bidderName: row.bidder_name,
    bidderEmail: row.bidder_email,
    amount: Number(row.amount),
    createdAt: row.created_at,
  };
}

function mapMessage(row: MessageRow): RequestMessage {
  return {
    id: row.id,
    requestId: row.request_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    body: row.body,
    createdAt: row.created_at,
  };
}

function mapWanted(row: WantedRow): WantedRequest {
  return {
    id: row.id,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    itemName: row.item_name,
    category: row.category,
    type: row.type,
    description: row.description,
    deadline: row.deadline,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapWantedMessage(row: WantedMessageRow): WantedMessage {
  return {
    id: row.id,
    wantedId: row.wanted_id,
    wantedItemName: row.wanted_item_name,
    posterId: row.poster_id,
    posterName: row.poster_name,
    helperId: row.helper_id,
    helperName: row.helper_name,
    senderId: row.sender_id,
    senderName: row.sender_name,
    body: row.body,
    createdAt: row.created_at,
  };
}

export function parseBasePrice(priceText: string): number {
  const match = priceText.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

export function getUniqueBidderBids(bids: ListingBid[]): ListingBid[] {
  const sorted = [...bids].sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const seenBidders = new Set<string>();
  const unique: ListingBid[] = [];
  for (const bid of sorted) {
    if (seenBidders.has(bid.bidderId)) continue;
    seenBidders.add(bid.bidderId);
    unique.push(bid);
  }
  return unique;
}

export function getUnavailableLabel(mode: string): string {
  switch (mode) {
    case "Sell":
      return "Sold";
    case "Giveaway":
      return "Claimed";
    case "Exchange":
      return "Exchanged";
    case "Rent":
      return "Rented";
    default:
      return "Borrowed";
  }
}

export function getListingLifecycle(listing: Listing, nowMs = Date.now()) {
  const reservedMs = listing.reservedAt
    ? new Date(listing.reservedAt).getTime()
    : null;
  const soldMs = listing.soldAt ? new Date(listing.soldAt).getTime() : null;

  if (listing.status === "Unavailable") {
    const finalizedAtMs = soldMs ?? reservedMs;
    const hideFromHomepage =
      finalizedAtMs === null
        ? true
        : nowMs - finalizedAtMs >= SOLD_HOMEPAGE_GRACE_MS;

    return {
      effectiveStatus: "Unavailable" as const,
      remainingHoldMs: 0,
      canReverse: false,
      hideFromHomepage,
    };
  }

  if (listing.status === "Reserved" && reservedMs !== null) {
    const autoFinalizedAtMs = reservedMs + RESERVATION_HOLD_MS;
    if (nowMs >= autoFinalizedAtMs) {
      return {
        effectiveStatus: "Unavailable" as const,
        remainingHoldMs: 0,
        canReverse: false,
        hideFromHomepage: nowMs - autoFinalizedAtMs >= SOLD_HOMEPAGE_GRACE_MS,
      };
    }

    return {
      effectiveStatus: "Reserved" as const,
      remainingHoldMs: autoFinalizedAtMs - nowMs,
      canReverse: true,
      hideFromHomepage: false,
    };
  }

  return {
    effectiveStatus: "Available" as const,
    remainingHoldMs: 0,
    canReverse: false,
    hideFromHomepage: false,
  };
}

export function formatRemainingHold(ms: number): string {
  if (ms <= 0) return "Expired";
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m left`;
  }
  return `${minutes}m left`;
}

export async function fetchListings(): Promise<Listing[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ListingRow[]).map(mapListing);
}

export async function fetchListingById(id: string): Promise<Listing | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapListing(data as ListingRow) : null;
}

export async function createListing(input: {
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
  quantity?: number;
  bidding: boolean;
}): Promise<Listing> {
  const supabase = createClient();
  const safeQuantity = Math.max(1, Math.floor(input.quantity ?? 1));
  const { data, error } = await supabase
    .from("listings")
    .insert({
      owner_id: input.ownerId,
      owner_name: input.ownerName,
      owner_email: input.ownerEmail,
      name: input.name,
      category: input.category,
      description: input.description,
      condition: input.condition,
      mode: input.mode,
      price: input.price,
      contact: input.contact,
      image_url: input.imageUrl ?? null,
      quantity: safeQuantity,
      bidding: input.bidding,
      status: "Available",
      reserved_at: null,
      sold_at: null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapListing(data as ListingRow);
}

export async function updateListing(
  id: string,
  updates: Partial<{
    name: string;
    category: string;
    description: string;
    condition: string;
    mode: string;
    price: string;
    contact: string;
    quantity: number;
    bidding: boolean;
    status: "Available" | "Reserved" | "Unavailable";
    reserved_at: string | null;
    sold_at: string | null;
  }>
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("listings")
    .update(updates)
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function removeListing(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("listings").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function fetchAllBids(): Promise<ListingBid[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("bids")
    .select("*")
    .order("amount", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as BidRow[]).map(mapBid);
}

export async function fetchBidsForListing(
  listingId: string
): Promise<ListingBid[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("bids")
    .select("*")
    .eq("listing_id", listingId)
    .order("amount", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as BidRow[]).map(mapBid);
}

export async function placeBid(input: {
  listingId: string;
  bidderId: string;
  bidderName: string;
  bidderEmail: string;
  amount: number;
}): Promise<ListingBid> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("bids")
    .insert({
      listing_id: input.listingId,
      bidder_id: input.bidderId,
      bidder_name: input.bidderName,
      bidder_email: input.bidderEmail,
      amount: input.amount,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapBid(data as BidRow);
}

export async function fetchUserRequests(): Promise<ItemRequest[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as RequestRow[]).map(mapRequest);
}

export async function fetchActiveRequestForListing(
  listingId: string,
  requesterId: string
): Promise<ItemRequest | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .eq("listing_id", listingId)
    .eq("requester_id", requesterId)
    .in("status", ["Pending", "Accepted"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRequest(data as RequestRow) : null;
}

export async function createItemRequest(input: {
  listingId: string;
  itemName: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  duration: string;
  offerAmount?: string;
  message: string;
}): Promise<ItemRequest> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("requests")
    .insert({
      listing_id: input.listingId,
      item_name: input.itemName,
      owner_id: input.ownerId,
      owner_name: input.ownerName,
      owner_email: input.ownerEmail,
      requester_id: input.requesterId,
      requester_name: input.requesterName,
      requester_email: input.requesterEmail,
      duration: input.duration,
      offer_amount: input.offerAmount || null,
      message: input.message,
      status: "Pending",
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRequest(data as RequestRow);
}

export async function acceptItemRequest(
  request: ItemRequest,
  ownerContact: string
) {
  const supabase = createClient();
  const nowIso = new Date().toISOString();

  if (request.listingId) {
    const { data: alreadyAccepted, error: checkError } = await supabase
      .from("requests")
      .select("id")
      .eq("listing_id", request.listingId)
      .eq("status", "Accepted")
      .neq("id", request.id)
      .limit(1);

    if (checkError) throw new Error(checkError.message);
    if (alreadyAccepted && alreadyAccepted.length > 0) {
      throw new Error(
        "You already accepted another request. Reverse that acceptance first if you want to switch."
      );
    }
  }

  const { error: acceptError } = await supabase
    .from("requests")
    .update({
      status: "Accepted",
      owner_contact: ownerContact,
      accepted_at: nowIso,
    })
    .eq("id", request.id);

  if (acceptError) throw new Error(acceptError.message);

  // Reserve the listing for 24h instead of marking it Sold immediately or closing other requests
  if (request.listingId) {
    const { error: reserveError } = await supabase
      .from("listings")
      .update({
        status: "Reserved",
        reserved_at: nowIso,
        sold_at: null,
      })
      .eq("id", request.listingId);

    if (reserveError) throw new Error(reserveError.message);
  }

  return nowIso;
}

export async function reverseAcceptedRequest(request: ItemRequest) {
  const supabase = createClient();

  const { error: reqError } = await supabase
    .from("requests")
    .update({
      status: "Pending",
      owner_contact: null,
      accepted_at: null,
    })
    .eq("id", request.id);

  if (reqError) throw new Error(reqError.message);

  if (request.listingId) {
    const { error: listingError } = await supabase
      .from("listings")
      .update({
        status: "Available",
        reserved_at: null,
        sold_at: null,
      })
      .eq("id", request.listingId);

    if (listingError) throw new Error(listingError.message);
  }
}

export async function confirmListingSold(
  listingId: string,
  currentQuantity = 1
): Promise<{ soldAt: string | null; remainingQuantity: number }> {
  const supabase = createClient();
  const nowIso = new Date().toISOString();

  if (currentQuantity > 1) {
    const nextQty = currentQuantity - 1;
    const { error: decrementError } = await supabase
      .from("listings")
      .update({
        quantity: nextQty,
        status: "Available",
        reserved_at: null,
        sold_at: null,
      })
      .eq("id", listingId);

    if (decrementError) throw new Error(decrementError.message);
    return { soldAt: null, remainingQuantity: nextQty };
  }

  const { error: listingError } = await supabase
    .from("listings")
    .update({
      status: "Unavailable",
      sold_at: nowIso,
    })
    .eq("id", listingId);

  if (listingError) throw new Error(listingError.message);

  // Now that the item is confirmed sold/completed, close remaining pending requests
  const { error: closeError } = await supabase
    .from("requests")
    .update({ status: "Rejected" })
    .eq("listing_id", listingId)
    .eq("status", "Pending");

  if (closeError) throw new Error(closeError.message);

  return { soldAt: nowIso, remainingQuantity: 0 };
}

export async function reopenListing(listingId: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("listings")
    .update({
      status: "Available",
      reserved_at: null,
      sold_at: null,
    })
    .eq("id", listingId);

  if (error) throw new Error(error.message);
}

export async function rejectItemRequest(requestId: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("requests")
    .update({ status: "Rejected" })
    .eq("id", requestId);

  if (error) throw new Error(error.message);
}

export async function acceptWinningBid(
  listing: Listing,
  winningBid: ListingBid,
  ownerContact: string
): Promise<{ request: ItemRequest; reservedAt: string }> {
  const supabase = createClient();
  const nowIso = new Date().toISOString();

  const { data: alreadyAccepted, error: checkError } = await supabase
    .from("requests")
    .select("id")
    .eq("listing_id", listing.id)
    .eq("status", "Accepted")
    .limit(1);

  if (checkError) throw new Error(checkError.message);
  if (alreadyAccepted && alreadyAccepted.length > 0) {
    throw new Error(
      "This listing already has an accepted request. Reverse it first to switch."
    );
  }

  const durationLabel =
    listing.mode === "Sell"
      ? "One-time purchase (Winning Bid)"
      : listing.mode === "Giveaway"
      ? "Pickup (Winning Bid)"
      : "Winning Auction Bid";

  const { data, error } = await supabase
    .from("requests")
    .insert({
      listing_id: listing.id,
      item_name: listing.name,
      owner_id: listing.ownerId,
      owner_name: listing.ownerName,
      owner_email: listing.ownerEmail,
      owner_contact: ownerContact,
      requester_id: winningBid.bidderId,
      requester_name: winningBid.bidderName,
      requester_email: winningBid.bidderEmail,
      duration: durationLabel,
      offer_amount: `Winning Bid: ₹${winningBid.amount}`,
      message: `Your bid of ₹${winningBid.amount} was accepted by ${listing.ownerName}.`,
      status: "Accepted",
      accepted_at: nowIso,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  // Reserve the listing for 24h (keeps other requests open until confirmed sold)
  const { error: reserveError } = await supabase
    .from("listings")
    .update({
      status: "Reserved",
      reserved_at: nowIso,
      sold_at: null,
    })
    .eq("id", listing.id);

  if (reserveError) throw new Error(reserveError.message);

  return { request: mapRequest(data as RequestRow), reservedAt: nowIso };
}

export async function cancelItemRequest(requestId: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("requests")
    .delete()
    .eq("id", requestId);

  if (error) throw new Error(error.message);
}

export async function deleteItemRequest(requestId: string) {
  return cancelItemRequest(requestId);
}

export async function clearRequestMessages(requestId: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("request_messages")
    .delete()
    .eq("request_id", requestId);

  if (error) throw new Error(error.message);
}

export async function fetchRequestMessages(
  requestId: string
): Promise<RequestMessage[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("request_messages")
    .select("*")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as MessageRow[]).map(mapMessage);
}

export async function fetchIncomingMessagesForUser(
  userId: string
): Promise<RequestMessage[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("request_messages")
    .select("*")
    .neq("sender_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw new Error(error.message);
  return (data as MessageRow[]).map(mapMessage);
}

export async function sendRequestMessage(input: {
  requestId: string;
  senderId: string;
  senderName: string;
  body: string;
}): Promise<RequestMessage> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("request_messages")
    .insert({
      request_id: input.requestId,
      sender_id: input.senderId,
      sender_name: input.senderName,
      body: input.body,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapMessage(data as MessageRow);
}

export async function fetchWantedRequests(): Promise<WantedRequest[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("wanted_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as WantedRow[]).map(mapWanted);
}

export async function createWantedRequest(input: {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  itemName: string;
  category: string;
  type: "Borrow" | "Buy" | "Exchange" | "Free";
  description: string;
  deadline: string;
}): Promise<WantedRequest> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("wanted_requests")
    .insert({
      requester_id: input.requesterId,
      requester_name: input.requesterName,
      requester_email: input.requesterEmail,
      item_name: input.itemName,
      category: input.category,
      type: input.type,
      description: input.description,
      deadline: input.deadline,
      status: "Open",
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapWanted(data as WantedRow);
}

export async function setWantedRequestStatus(
  id: string,
  status: "Open" | "Fulfilled"
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("wanted_requests")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function removeWantedRequest(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("wanted_requests")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function fetchWantedMessagesForUser(): Promise<WantedMessage[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("wanted_messages")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as WantedMessageRow[]).map(mapWantedMessage);
}

export async function fetchIncomingWantedMessagesForUser(
  userId: string
): Promise<WantedMessage[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("wanted_messages")
    .select("*")
    .neq("sender_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw new Error(error.message);
  return (data as WantedMessageRow[]).map(mapWantedMessage);
}

export async function fetchWantedThreadMessages(params: {
  wantedId: string | null;
  posterId: string;
  helperId: string;
  wantedItemName: string;
}): Promise<WantedMessage[]> {
  const supabase = createClient();
  let query = supabase
    .from("wanted_messages")
    .select("*")
    .eq("poster_id", params.posterId)
    .eq("helper_id", params.helperId)
    .order("created_at", { ascending: true });

  if (params.wantedId) {
    query = query.eq("wanted_id", params.wantedId);
  } else {
    query = query
      .is("wanted_id", null)
      .eq("wanted_item_name", params.wantedItemName);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as WantedMessageRow[]).map(mapWantedMessage);
}

export async function sendWantedMessage(input: {
  wantedId: string | null;
  wantedItemName: string;
  posterId: string;
  posterName: string;
  helperId: string;
  helperName: string;
  senderId: string;
  senderName: string;
  body: string;
}): Promise<WantedMessage> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("wanted_messages")
    .insert({
      wanted_id: input.wantedId,
      wanted_item_name: input.wantedItemName,
      poster_id: input.posterId,
      poster_name: input.posterName,
      helper_id: input.helperId,
      helper_name: input.helperName,
      sender_id: input.senderId,
      sender_name: input.senderName,
      body: input.body,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapWantedMessage(data as WantedMessageRow);
}

export async function clearWantedThreadMessages(params: {
  wantedId: string | null;
  posterId: string;
  helperId: string;
  wantedItemName: string;
}) {
  const supabase = createClient();
  let query = supabase
    .from("wanted_messages")
    .delete()
    .eq("poster_id", params.posterId)
    .eq("helper_id", params.helperId);

  if (params.wantedId) {
    query = query.eq("wanted_id", params.wantedId);
  } else {
    query = query
      .is("wanted_id", null)
      .eq("wanted_item_name", params.wantedItemName);
  }

  const { error } = await query;
  if (error) throw new Error(error.message);
}
