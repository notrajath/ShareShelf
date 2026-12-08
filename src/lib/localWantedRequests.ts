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

export function getWantedRequests(): WantedRequest[] {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(localStorage.getItem(WANTED_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveWantedRequest(request: WantedRequest) {
  const requests = getWantedRequests();
  requests.unshift(request);

  localStorage.setItem(WANTED_KEY, JSON.stringify(requests));
}

export function updateWantedRequestStatus(
  id: string,
  status: "Open" | "Fulfilled"
) {
  const requests = getWantedRequests().map((request) =>
    request.id === id ? { ...request, status } : request
  );

  localStorage.setItem(WANTED_KEY, JSON.stringify(requests));
}