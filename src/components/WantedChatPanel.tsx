"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  clearWantedThreadMessages,
  fetchWantedThreadMessages,
  sendWantedMessage,
} from "@/lib/marketplace";
import { markNotificationKeysRead } from "@/lib/notifications";
import type { AuthUser, WantedMessage } from "@/lib/types";

type WantedChatPanelProps = {
  wantedId: string | null;
  wantedItemName: string;
  posterId: string;
  posterName: string;
  helperId: string;
  helperName: string;
  currentUser: AuthUser;
  onCleared?: () => void;
};

export default function WantedChatPanel({
  wantedId,
  wantedItemName,
  posterId,
  posterName,
  helperId,
  helperName,
  currentUser,
  onCleared,
}: WantedChatPanelProps) {
  const [messages, setMessages] = useState<WantedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      try {
        const rows = await fetchWantedThreadMessages({
          wantedId,
          posterId,
          helperId,
          wantedItemName,
        });
        if (active) {
          setMessages(rows);
          const incomingKeys = rows
            .filter((msg) => msg.senderId !== currentUser.id)
            .map((msg) => `wmsg:${msg.id}`);
          markNotificationKeysRead(currentUser.id, incomingKeys);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load chat."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const channel = supabase
      .channel(`wanted_messages:${wantedId || "deleted"}:${posterId}:${helperId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wanted_messages",
        },
        () => {
          void load();
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [wantedId, wantedItemName, posterId, helperId, currentUser.id]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    setError("");
    try {
      const inserted = await sendWantedMessage({
        wantedId,
        wantedItemName,
        posterId,
        posterName,
        helperId,
        helperName,
        senderId: currentUser.id,
        senderName: currentUser.name,
        body: trimmed,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]
      );
      setDraft("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send message."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleClearChat() {
    setClearing(true);
    setError("");
    try {
      await clearWantedThreadMessages({
        wantedId,
        posterId,
        helperId,
        wantedItemName,
      });
      setMessages([]);
      onCleared?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to clear chat."
      );
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-page-alt)] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-wider text-[var(--text-accent)]">
          💬 Wanted Chat
        </p>

        {messages.length > 0 && (
          <button
            type="button"
            disabled={clearing}
            onClick={() => void handleClearChat()}
            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
          >
            {clearing ? "Clearing..." : "Clear Chat"}
          </button>
        )}
      </div>

      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading chat...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No messages yet. Let {currentUser.id === posterId ? helperName : posterName} know if you can help!
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === currentUser.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isMine ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-5 ${
                    isMine
                      ? "bg-[var(--accent-primary)] text-white"
                      : "border border-[var(--border-soft)] bg-[var(--bg-card)] text-[var(--text-main)]"
                  }`}
                >
                  <p className="font-bold opacity-80">{msg.senderName}</p>
                  <p className="mt-0.5">{msg.body}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>
      )}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message..."
          className="flex-1 rounded-xl border border-[var(--border-input)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)] outline-none focus:border-[var(--accent-highlight)]"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="rounded-xl bg-[var(--accent-secondary)] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {sending ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
