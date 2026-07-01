"use client";

import { useState, useId } from "react";
import { v4 as uuidv4 } from "uuid";
import { contacts, nextUpcomingEvent } from "@/lib/company";
import EmailPreview from "./EmailPreview";

const OPT_IN_IDS = new Set(
  contacts.filter((c) => c.opt_in).map((c) => c.id)
);

// Stable draft ID for the lifetime of this page mount
let draftId = uuidv4();

type SentAnnouncement = {
  id: string;
  subject: string;
  body: string;
  created_at: string;
  recipient_count: number;
};

export default function ComposeForm({
  initialLog,
}: {
  initialLog: SentAnnouncement[];
}) {
  const formId = useId();
  const upcomingEvent = nextUpcomingEvent();

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(contacts.filter((c) => c.opt_in).map((c) => c.id))
  );
  const [status, setStatus] = useState<
    | { type: "idle" }
    | { type: "sending" }
    | { type: "success"; queued: number; already_sent: number }
    | { type: "error"; message: string }
  >({ type: "idle" });
  const [log, setLog] = useState<SentAnnouncement[]>(initialLog);

  function toggleContact(id: string) {
    if (!OPT_IN_IDS.has(id)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function insertEventShortcut() {
    if (!upcomingEvent) return;
    const dateStr = new Date(upcomingEvent.starts_at).toLocaleDateString(
      "en-GB",
      { day: "numeric", month: "long" }
    );
    setSubject(upcomingEvent.title);
    setBody(
      `${upcomingEvent.description ?? upcomingEvent.title}\n\nJoins us from ${dateStr}. We look forward to seeing you.`
    );
  }

  async function handleSend() {
    if (!subject.trim() || !body.trim()) return;
    if (selectedIds.size === 0) return;

    setStatus({ type: "sending" });

    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcement_id: draftId,
          subject: subject.trim(),
          body: body.trim(),
          recipient_ids: Array.from(selectedIds),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setStatus({ type: "error", message: err.error ?? "Send failed" });
        return;
      }

      const data = await res.json();
      setStatus({
        type: "success",
        queued: data.queued,
        already_sent: data.already_sent,
      });

      // Refresh log
      const logRes = await fetch("/api/announcements");
      if (logRes.ok) setLog(await logRes.json());

      // New draft gets a new ID so the next send is treated as a fresh announcement
      if (data.queued > 0) {
        draftId = uuidv4();
        setSubject("");
        setBody("");
        setSelectedIds(new Set(contacts.filter((c) => c.opt_in).map((c) => c.id)));
      }
    } catch {
      setStatus({ type: "error", message: "Network error" });
    }
  }

  const canSend =
    subject.trim().length > 0 &&
    body.trim().length > 0 &&
    selectedIds.size > 0 &&
    status.type !== "sending";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">
            Send an announcement
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Trattoria Da Lucia · {contacts.filter((c) => c.opt_in).length} opted-in contacts
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left — compose */}
          <div className="space-y-5">
            {/* Event shortcut */}
            {upcomingEvent && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between gap-4">
                <div className="text-sm">
                  <span className="font-medium text-amber-800">
                    Coming up:
                  </span>{" "}
                  <span className="text-amber-700">{upcomingEvent.title}</span>
                  <span className="text-amber-500 ml-1">
                    · {new Date(upcomingEvent.starts_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <button
                  onClick={insertEventShortcut}
                  className="text-xs font-medium text-amber-700 hover:text-amber-900 border border-amber-300 rounded px-2.5 py-1 whitespace-nowrap hover:bg-amber-100 transition-colors"
                >
                  Insert
                </button>
              </div>
            )}

            {/* Subject */}
            <div>
              <label
                htmlFor={`${formId}-subject`}
                className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1.5"
              >
                Subject
              </label>
              <input
                id={`${formId}-subject`}
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Terrace is open this weekend"
                className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-transparent"
                style={{ "--tw-ring-color": "#7A1F1F" } as React.CSSProperties}
              />
            </div>

            {/* Body */}
            <div>
              <label
                htmlFor={`${formId}-body`}
                className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1.5"
              >
                Message
              </label>
              <textarea
                id={`${formId}-body`}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your message here…"
                rows={6}
                className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-offset-0 focus:border-transparent"
              />
            </div>

            {/* Recipients */}
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                Send to
              </p>
              <ul className="space-y-1">
                {contacts.map((c) => {
                  const opted = c.opt_in;
                  const checked = selectedIds.has(c.id);
                  return (
                    <li
                      key={c.id}
                      onClick={() => toggleContact(c.id)}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                        opted
                          ? "cursor-pointer hover:bg-gray-100"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          readOnly
                          checked={opted && checked}
                          disabled={!opted}
                          className="rounded"
                          style={{ accentColor: "#7A1F1F" }}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleContact(c.id)}
                        />
                        <span className="text-gray-800">
                          {c.name ?? c.email}
                        </span>
                        {c.locale && (
                          <span className="text-xs text-gray-400">
                            {c.locale}
                          </span>
                        )}
                      </div>
                      {!opted && (
                        <span className="text-xs text-gray-400">
                          not opted in
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-gray-400 mt-2">
                {selectedIds.size} of {contacts.filter((c) => c.opt_in).length} opted-in selected
              </p>
            </div>

            {/* Send button + status */}
            <div className="space-y-2">
              <button
                onClick={handleSend}
                disabled={!canSend}
                className="w-full rounded-lg py-2.5 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: canSend ? "#7A1F1F" : undefined,
                  color: canSend ? "#E8D9B5" : undefined,
                }}
              >
                {status.type === "sending"
                  ? "Sending…"
                  : `Send to ${selectedIds.size} recipient${selectedIds.size !== 1 ? "s" : ""}`}
              </button>

              {status.type === "success" && (
                <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm">
                  {status.queued > 0 ? (
                    <span className="text-green-700">
                      ✓ Sent to {status.queued} recipient{status.queued !== 1 ? "s" : ""}
                      {status.already_sent > 0 &&
                        ` · ${status.already_sent} already received`}
                    </span>
                  ) : (
                    <span className="text-amber-700">
                      Already sent — {status.already_sent} recipient{status.already_sent !== 1 ? "s" : ""} already received this announcement.
                    </span>
                  )}
                </div>
              )}

              {status.type === "error" && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {status.message}
                </div>
              )}
            </div>
          </div>

          {/* Right — preview */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Preview
            </p>
            <EmailPreview subject={subject} body={body} />
          </div>
        </div>

        {/* Sent log */}
        {log.length > 0 && (
          <div className="mt-14">
            <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
              Sent announcements
            </h2>
            <ul className="space-y-2">
              {log.map((a) => (
                <li
                  key={a.id}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {a.subject}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(a.created_at).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {a.recipient_count} recipient{a.recipient_count !== 1 ? "s" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
