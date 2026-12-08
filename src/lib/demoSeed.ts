import { getAccounts, login, logout, signup } from "@/lib/localAuth";
import { getListings, LocalListing } from "@/lib/localListings";
import { getRequests, LocalRequest } from "@/lib/localRequests";
import { notifyStorageChange } from "@/lib/localStoreSync";
import {
  getWantedRequests,
  WantedRequest,
} from "@/lib/localWantedRequests";

export const DEMO_ACCOUNTS = {
  studentA: {
    name: "Aarav Sharma",
    email: "aarav@campus.edu",
    password: "demo1234",
  },
  studentB: {
    name: "Maya Verma",
    email: "maya@campus.edu",
    password: "demo1234",
  },
} as const;

async function ensureAccount(name: string, email: string, password: string) {
  const existing = getAccounts().find(
    (account) => account.email === email.toLowerCase()
  );
  if (existing) {
    return { id: existing.id, name: existing.name, email: existing.email };
  }
  return signup(name, email, password);
}

export async function ensureDemoData(forceReset = false) {
  if (typeof window === "undefined") return;

  const previousUserRaw = forceReset
    ? null
    : localStorage.getItem("shareshelf-user");

  if (forceReset) {
    localStorage.removeItem("shareshelf-accounts");
    localStorage.removeItem("shareshelf-user");
    localStorage.removeItem("shareshelf-listings");
    localStorage.removeItem("shareshelf-requests");
    localStorage.removeItem("shareshelf-wanted-requests");
  }

  const studentA = await ensureAccount(
    DEMO_ACCOUNTS.studentA.name,
    DEMO_ACCOUNTS.studentA.email,
    DEMO_ACCOUNTS.studentA.password
  );
  const studentB = await ensureAccount(
    DEMO_ACCOUNTS.studentB.name,
    DEMO_ACCOUNTS.studentB.email,
    DEMO_ACCOUNTS.studentB.password
  );

  if (!forceReset) {
    if (previousUserRaw) {
      localStorage.setItem("shareshelf-user", previousUserRaw);
    } else {
      localStorage.removeItem("shareshelf-user");
    }
  }

  if (forceReset || getListings().length === 0) {
    const demoListings: LocalListing[] = [
      {
        id: "demo-listing-calc",
        name: "Casio FX-991ES Scientific Calculator",
        category: "Electronics",
        description:
          "Clean, fully working scientific calculator allowed in semester exams. Includes protective slide cover.",
        condition: "Like New",
        price: "₹20 / day",
        owner: studentA.name,
        ownerId: studentA.id,
        ownerEmail: studentA.email,
        mode: "Borrow",
        contact: "Hostel Block B, Room 214 · +91 98765 43210",
        bidding: true,
        status: "Available",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "demo-listing-lamp",
        name: "Rechargeable Study Desk Lamp",
        category: "Hostel Essentials",
        description:
          "Warm/cool LED study lamp with 3 brightness levels and USB-C charging cable.",
        condition: "Good",
        price: "₹250",
        owner: studentB.name,
        ownerId: studentB.id,
        ownerEmail: studentB.email,
        mode: "Sell",
        contact: "Girls Hostel Wing C · maya@campus.edu",
        bidding: true,
        status: "Available",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: "demo-listing-drafting",
        name: "Engineering Drawing Mini-Drafter",
        category: "Tools & Equipment",
        description:
          "Complete mini-drafter with carrying case for 1st-year engineering graphics lab.",
        condition: "Good",
        price: "Free",
        owner: studentA.name,
        ownerId: studentA.id,
        ownerEmail: studentA.email,
        mode: "Giveaway",
        contact: "Library steps at 5 PM · aarav@campus.edu",
        bidding: false,
        status: "Available",
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
    ];
    localStorage.setItem("shareshelf-listings", JSON.stringify(demoListings));
  }

  if (forceReset || getRequests().length === 0) {
    const demoRequests: LocalRequest[] = [
      {
        id: "demo-request-1",
        itemName: "Casio FX-991ES Scientific Calculator",
        listingId: "demo-listing-calc",
        ownerId: studentA.id,
        ownerName: studentA.name,
        ownerEmail: studentA.email,
        ownerContact: "Hostel Block B, Room 214 · +91 98765 43210",
        requesterId: studentB.id,
        requesterName: studentB.name,
        requesterEmail: studentB.email,
        duration: "3 days (Mon–Wed)",
        offerAmount: "₹50 total for 3 days",
        message: "Need it for my Engineering Mathematics midterm on Wednesday!",
        status: "Pending",
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
    ];
    localStorage.setItem("shareshelf-requests", JSON.stringify(demoRequests));
  }

  if (forceReset || getWantedRequests().length === 0) {
    const demoWanted: WantedRequest[] = [
      {
        id: "demo-wanted-1",
        itemName: "Chemistry Lab Coat (Size M)",
        category: "Fashion",
        type: "Borrow",
        description:
          "Need a white cotton lab coat for Friday morning chemistry practicals. Will wash and return promptly.",
        deadline: new Date(Date.now() + 86400000 * 4)
          .toISOString()
          .slice(0, 10),
        requesterName: studentB.name,
        requesterEmail: studentB.email,
        requesterId: studentB.id,
        status: "Open",
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
      },
      {
        id: "demo-wanted-2",
        itemName: "Arduino Uno Starter Kit",
        category: "Electronics",
        type: "Exchange",
        description:
          "Looking to borrow or exchange a Raspberry Pi Pico kit for an Arduino Uno + breadboard for our DTL prototype.",
        deadline: "",
        requesterName: studentA.name,
        requesterEmail: studentA.email,
        requesterId: studentA.id,
        status: "Open",
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
    ];
    localStorage.setItem(
      "shareshelf-wanted-requests",
      JSON.stringify(demoWanted)
    );
  }

  // Keep user logged out if forceReset was requested so login screen is clean
  if (forceReset) {
    logout();
  } else {
    notifyStorageChange();
  }
}

export async function loginAsDemoStudent(which: "studentA" | "studentB") {
  await ensureDemoData(false);
  const target = DEMO_ACCOUNTS[which];
  return login(target.email, target.password);
}
