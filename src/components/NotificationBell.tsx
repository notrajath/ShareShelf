"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  fetchIncomingMessagesForUser,
  fetchIncomingWantedMessagesForUser,
  fetchUserRequests,
} from "@/lib/marketplace";
import {
  loadReadNotificationKeys,
  markNotificationKeysRead,
  saveReadNotificationKeys,
} from "@/lib/notifications";
import type {
  AuthUser,
  ItemRequest,
  RequestMessage,
  WantedMessage,
} from "@/lib/types";

type AppNotification = {
  key: string;
  kind: "request" | "status" | "message";
  title: string;
  subtitle: string;
  href: string;
  createdAt: string;
};

function buildNotifications(
  user: AuthUser,
  requests: ItemRequest[],
  messages: RequestMessage[],
  wantedMessages: WantedMessage[]
): AppNotification[] {
  const items: AppNotification[] = [];

  for (const req of requests) {
    if (req.ownerId === user.id && req.status === "Pending") {
      items.push({
        key: `req:${req.id}:Pending`,
        kind: "request",
        title: `${req.requesterName} requested ${req.itemName}`,
        subtitle: req.offerAmount
          ? `Offer: ${req.offerAmount}`
          : req.message || "Tap to review request",
        href: `/dashboard?tab=${encodeURIComponent(
          "Requests Received"
        )}&requestId=${encodeURIComponent(req.id)}`,
        createdAt: req.createdAt,
      });
    } else if (req.requesterId === user.id && req.status !== "Pending") {
      items.push({
        key: `req:${req.id}:${req.status}`,
        kind: "status",
        title:
          req.status === "Accepted"
            ? `Accepted: ${req.itemName}`
            : `Declined: ${req.itemName}`,
        subtitle:
          req.status === "Accepted"
            ? `${req.ownerName} accepted — view contact & chat`
            : `${req.ownerName} declined this request`,
        href: `/dashboard?tab=${encodeURIComponent(
          "My Requests"
        )}&requestId=${encodeURIComponent(req.id)}`,
        createdAt: req.acceptedAt || req.createdAt,
      });
    }
  }

  for (const msg of messages) {
    const parentReq = requests.find((r) => r.id === msg.requestId);
    const tab =
      parentReq?.ownerId === user.id ? "Requests Received" : "My Requests";
    items.push({
      key: `msg:${msg.id}`,
      kind: "message",
      title: `Message from ${msg.senderName}`,
      subtitle: parentReq
        ? `${parentReq.itemName}: "${msg.body}"`
        : msg.body,
      href: `/dashboard?tab=${encodeURIComponent(
        tab
      )}&requestId=${encodeURIComponent(msg.requestId)}&chat=1`,
      createdAt: msg.createdAt,
    });
  }

  for (const wmsg of wantedMessages) {
    items.push({
      key: `wmsg:${wmsg.id}`,
      kind: "message",
      title: `Wanted chat: ${wmsg.senderName}`,
      subtitle: `${wmsg.wantedItemName}: "${wmsg.body}"`,
      href: `/dashboard?tab=${encodeURIComponent(
        "My Wanted"
      )}&wantedId=${encodeURIComponent(
        wmsg.wantedId || ""
      )}&helperId=${encodeURIComponent(
        wmsg.helperId
      )}&wantedItem=${encodeURIComponent(wmsg.wantedItemName)}&chat=1`,
      createdAt: wmsg.createdAt,
    });
  }

  return items.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export default function NotificationBell({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readKeys, setReadKeys] = useState<string[]>(() =>
    loadReadNotificationKeys(user.id)
  );
  const [liveToast, setLiveToast] = useState<AppNotification | null>(null);
  const [dropdownStyle, setDropdownStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const seenKeysRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateDropdownPosition = useCallback(() => {
    if (!containerRef.current || typeof document === "undefined") return;
    const rect = containerRef.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const width = Math.min(384, vw - 24);
    const left = Math.max(12, Math.min(rect.right - width, vw - width - 12));
    const top = Math.max(12, Math.min(rect.bottom + 8, vh - 120));
    setDropdownStyle({ top, left, width });
  }, []);

  const showToast = useCallback((notif: AppNotification) => {
    setLiveToast(notif);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setLiveToast(null);
    }, 9000);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function syncNotifications(isRealtimeEvent: boolean) {
      try {
        const [requests, incomingMessages, incomingWantedMessages] =
          await Promise.all([
            fetchUserRequests(),
            fetchIncomingMessagesForUser(user.id),
            fetchIncomingWantedMessagesForUser(user.id),
          ]);
        if (!active) return;

        const nextList = buildNotifications(
          user,
          requests,
          incomingMessages,
          incomingWantedMessages
        );
        const currentRead = loadReadNotificationKeys(user.id);
        setReadKeys(currentRead);
        setNotifications(nextList);

        if (seenKeysRef.current === null) {
          seenKeysRef.current = new Set(nextList.map((n) => n.key));
        } else if (isRealtimeEvent) {
          const newest = nextList.find(
            (n) =>
              !seenKeysRef.current!.has(n.key) &&
              !currentRead.includes(n.key)
          );
          for (const n of nextList) {
            seenKeysRef.current.add(n.key);
          }
          if (newest) {
            showToast(newest);
          }
        }
      } catch {
        // Ignore transient polling/auth races
      }
    }

    void syncNotifications(false);

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        () => {
          void syncNotifications(true);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "request_messages" },
        () => {
          void syncNotifications(true);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wanted_messages" },
        () => {
          void syncNotifications(true);
        }
      )
      .subscribe();

    return () => {
      active = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      void supabase.removeChannel(channel);
    };
  }, [user, showToast]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node;
      const inButton = Boolean(containerRef.current?.contains(target));
      const inDropdown = Boolean(dropdownRef.current?.contains(target));
      if (!inButton && !inDropdown) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    function handleNotifsUpdated() {
      setReadKeys(loadReadNotificationKeys(user.id));
    }

    function handleViewportChange() {
      if (open) updateDropdownPosition();
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("shareshelf-notifs-updated", handleNotifsUpdated);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("shareshelf-notifs-updated", handleNotifsUpdated);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [user.id, open, updateDropdownPosition]);

  const unreadNotifications = notifications.filter(
    (n) => !readKeys.includes(n.key)
  );
  const unreadCount = unreadNotifications.length;

  function markAsRead(key: string) {
    if (readKeys.includes(key)) return;
    markNotificationKeysRead(user.id, [key]);
    setReadKeys(loadReadNotificationKeys(user.id));
  }

  function handleMarkAllRead() {
    const allKeys = Array.from(
      new Set([...readKeys, ...notifications.map((n) => n.key)])
    );
    setReadKeys(allKeys);
    saveReadNotificationKeys(user.id, allKeys);
  }

  function handleOpenNotification(notif: AppNotification) {
    markAsRead(notif.key);
    setOpen(false);
    setLiveToast(null);
    router.push(notif.href);
  }

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => {
            if (!open) updateDropdownPosition();
            setOpen((prev) => !prev);
          }}
          aria-label={`Notifications (${unreadCount} unread)`}
          aria-expanded={open}
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs transition hover:border-[var(--accent-highlight)] cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4.5 w-4.5"
          >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>

          {unreadCount > 0 && (
            <span
              data-testid="notification-badge"
              className="absolute -top-1.5 -right-1.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow ring-2 ring-[var(--bg-surface)]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

      </div>

      {open &&
        dropdownStyle &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              top: `${dropdownStyle.top}px`,
              left: `${dropdownStyle.left}px`,
              width: `${dropdownStyle.width}px`,
            }}
            className="fixed rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-3 shadow-2xl z-[70]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-2.5 px-1">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
                  Notifications
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {unreadCount > 0
                    ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                    : "All caught up"}
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-bold text-[var(--text-accent)] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-0.5">
              {unreadNotifications.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs font-bold text-[var(--text-main)]">
                    No unread notifications
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    New incoming requests and chat messages appear here.
                  </p>
                </div>
              ) : (
                unreadNotifications.slice(0, 12).map((notif) => (
                  <button
                    key={notif.key}
                    type="button"
                    onClick={() => handleOpenNotification(notif)}
                    className="flex w-full items-start gap-2.5 rounded-xl bg-[var(--bg-warm-tint)] p-2.5 text-left transition hover:opacity-95 cursor-pointer"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-600" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[var(--text-main)] truncate">
                        {notif.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2">
                        {notif.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold text-[var(--text-accent)]">
                      Open →
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="mt-2 border-t border-[var(--border-soft)] pt-2 text-center">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="text-xs font-bold text-[var(--text-accent)] hover:underline"
              >
                Open Full Dashboard →
              </Link>
            </div>
          </div>,
          document.body
        )}

      {/* LIVE POPUP TOAST NOTIFICATION */}
      {liveToast &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:w-96 z-[70] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <span className="mt-1 flex h-2.5 w-2.5 shrink-0 rounded-full bg-red-600 animate-pulse" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-black uppercase tracking-wider text-red-600">
                  New Notification
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[var(--text-main)]">
                  {liveToast.title}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
                  {liveToast.subtitle}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(liveToast)}
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                  >
                    Go to Request →
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveToast(null)}
                    className="rounded-lg border border-[var(--border-input)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                aria-label="Close popup notification"
                className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
