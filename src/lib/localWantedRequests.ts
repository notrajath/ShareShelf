import {
  notifyStorageChange,
  readCachedJson,
  useLocalStorageValue,
} from "@/lib/localStoreSync";

export type WantedRequest = {
  id: string;
  itemName: string;
  category: string;
  type: "Borrow" | "Buy" | "Exchange" | "Free";
  description: string;
  deadline: string;
  requesterName: string;
  requesterEmail: string;
  requesterId: string;
  status: "Open" | "Fulfilled";
  createdAt: string;
};

const WANTED_KEY = "shareshelf-wanted-requests";
const EMPTY_WANTED: WantedRequest[] = [];

export function getWantedRequests(): WantedRequest[] {
  return readCachedJson<WantedRequest[]>(WANTED_KEY, EMPTY_WANTED);
}

export function useWantedRequests(): WantedRequest[] {
  return useLocalStorageValue<WantedRequest[]>(WANTED_KEY, EMPTY_WANTED);
}

export function saveWantedRequest(request: WantedRequest) {
  const requests = getWantedRequests();

  localStorage.setItem(
    WANTED_KEY,
    JSON.stringify([request, ...requests])
  );
  notifyStorageChange();
}

export function updateWantedRequestStatus(
  id: string,
  status: "Open" | "Fulfilled"
) {
  const requests = getWantedRequests().map((request) =>
    request.id === id ? { ...request, status } : request
  );

  localStorage.setItem(WANTED_KEY, JSON.stringify(requests));
  notifyStorageChange();
}

export function deleteWantedRequest(id: string) {
  const requests = getWantedRequests().filter((request) => request.id !== id);

  localStorage.setItem(WANTED_KEY, JSON.stringify(requests));
  notifyStorageChange();
}