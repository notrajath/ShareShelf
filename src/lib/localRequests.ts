import {
  notifyStorageChange,
  readCachedJson,
  useLocalStorageValue,
} from "@/lib/localStoreSync";

export type LocalRequest = {
  id: string;
  itemName: string;
  listingId: string | null;
  ownerId: string | null;
  ownerName: string;
  ownerEmail: string;
  ownerContact?: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  duration: string;
  offerAmount?: string;
  message: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: string;
};

const REQUESTS_KEY = "shareshelf-requests";
const EMPTY_REQUESTS: LocalRequest[] = [];

export function getRequests(): LocalRequest[] {
  return readCachedJson<LocalRequest[]>(REQUESTS_KEY, EMPTY_REQUESTS);
}

export function useRequests(): LocalRequest[] {
  return useLocalStorageValue<LocalRequest[]>(REQUESTS_KEY, EMPTY_REQUESTS);
}

export function saveRequest(request: LocalRequest) {
  const requests = getRequests();

  localStorage.setItem(
    REQUESTS_KEY,
    JSON.stringify([request, ...requests])
  );
  notifyStorageChange();
}

export function updateRequestStatus(
  requestId: string,
  status: LocalRequest["status"]
) {
  const requests = getRequests().map((request) =>
    request.id === requestId ? { ...request, status } : request
  );

  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  notifyStorageChange();
}

export function deleteRequest(requestId: string) {
  const requests = getRequests().filter(
    (request) => request.id !== requestId
  );

  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  notifyStorageChange();
}