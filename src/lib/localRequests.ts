export type LocalRequest = {
  id: string;
  itemName: string;
  listingId: string | null;
  ownerId: string | null;
  ownerName: string;
  ownerEmail: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  duration: string;
  message: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: string;
};

const REQUESTS_KEY = "shareshelf-requests";

export function getRequests(): LocalRequest[] {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveRequest(request: LocalRequest) {
  const requests = getRequests();

  localStorage.setItem(
    REQUESTS_KEY,
    JSON.stringify([request, ...requests])
  );
}

export function updateRequestStatus(
  requestId: string,
  status: LocalRequest["status"]
) {
  const requests = getRequests().map((request) =>
    request.id === requestId ? { ...request, status } : request
  );

  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}

export function deleteRequest(requestId: string) {
  const requests = getRequests().filter(
    (request) => request.id !== requestId
  );

  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}