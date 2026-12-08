"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  fetchRequestMessages,
  sendRequestMessage,
} from "@/lib/marketplace";
import type { AuthUser, RequestMessage } from "@/lib/types";

type RequestChatPanelProps = {
  requestId: string;
  currentUser: AuthUser;
};

export default function RequestChatPanel({
  requestId,
  currentUser,
}: RequestChatPanelProps) {
  const [messages, setMessages] = useState<RequestMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      try {
        const rows = await fetchRequestMessages(requestId);
        if (active) setMessages(rows);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load messages."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const channel = supabase
      .channel(`request_messages:${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "request_messages",
          filter: `request_id=eq.${requestId}`,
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
  }, [requestId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    setError("");
    try {
      const inserted = await sendRequestMessage({
        requestId,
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

  return (
    <div className="mt-4 rounded-2xl border border-[#EBD5D9] bg-[#FFF9F3] p-4">
      <p className="text-xs font-black uppercase tracking-wider text-[#8A4E82]">
        💬 In-App Messages
      </p>

      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-[#765B83]">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-[#765B83]">
            No messages yet. Coordinate pickup time or location here!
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
                      ? "bg-[#542F62] text-white"
                      : "border border-[#EBD5D9] bg-white text-[#542F62]"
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
          className="flex-1 rounded-xl border border-[#D9C6D8] bg-white px-3 py-2 text-xs text-[#542F62] outline-none focus:border-[#542F62]"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="rounded-xl bg-[#6D55A1] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#542F62] disabled:opacity-50"
        >
          {sending ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
