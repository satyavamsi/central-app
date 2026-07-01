# Announcement Tool — Trattoria Da Lucia

A "compose & send announcement" feature for restaurants. Built as a take-home assignment.

## Running locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

SQLite database is created automatically at `./db.sqlite` on the first send. If you delete `db.sqlite` while the server is running, restart the server — SQLite keeps the old file descriptor open, so deletes only take effect after a restart.

---

## What I built

A single-page tool that lets a restaurant owner:

- **Write an announcement** — subject and body, with a one-click shortcut to pre-fill the next upcoming event from the fixture (e.g. "Truffle Week, 6 Jul")
- **Preview it** in a live panel styled with the restaurant's real branding — logo, colours, fonts, address — so the owner sees what their audience sees before sending
- **Choose recipients** — all 10 contacts are shown; the 6 opted-in are selectable, the 4 non-opted are visible but greyed out with a "not opted in" label (transparent about who's excluded and why)
- **Send it** — mocked, no real email; stored in SQLite and confirmed with a count of new recipients vs. already-sent

**Two things I'm most pleased with:**

1. **The idempotency guarantee is real, not described.** The send endpoint uses `INSERT OR IGNORE` against a composite primary key `(announcement_id, contact_id)` in SQLite. A double-click or replayed request inserts nothing — the database enforces it, not application logic. You can verify: first send returns `queued: 6, already_sent: 0`; second send with the same payload returns `queued: 0, already_sent: 6`.

2. **The preview.** I used only the branding fields that matter — colours, wordmark, address, tagline — and stopped there. The result looks like something a restaurant owner would actually send, not a demo of how many fixture fields I could render.

---

## What I deliberately did not build, and why

| Skipped | Why |
|---|---|
| Real email delivery | Mocked per spec. Wiring a provider (Resend, SES) is infra work, not the product judgment being tested here. |
| Auth | No user model in the fixture; out of scope for this slice. |
| i18n (fr/nl) | The fixture has translations but the announce-compose flow is in one language — adding locale-switching would be decoration, not product value for v1. |
| Rich text editor | "Terrace is open" doesn't need bold or bullets. A textarea is the right tool. |
| Scheduling / delayed sends | Real v2 feature; requires a job queue. Adding a datetime picker with no queue behind it would be dishonest. |
| Unsubscribe links, tracking | Real email concerns; not relevant to a mocked send. |
| Test suite | Spent the time on correctness of the idempotency mechanism instead, which the brief said it would test directly. |

---

## Where I used AI, and where I overrode or corrected it

I used Claude (claude-sonnet-4-6 via Claude Code) throughout. Here's the honest account:

**What I handed to it:**
- Initial scaffolding of the Next.js project and package setup
- First drafts of all the component and API route files
- The EmailPreview component layout (gave it the branding spec, it produced the structure)

**Where I directed it:**
- The recipient picker design: AI defaulted to filtering out non-opted contacts entirely. I overrode this — showing them greyed out with a "not opted in" label is better product UX; the owner can see who's excluded and understand why.
- The "Insert event" shortcut: AI didn't include this. I added it as a deliberate product decision — a restaurant owner sending "truffle week starts Monday" shouldn't have to type it from scratch.
- The `queued`/`already_sent` counter: AI's first version used `db.pragma("changes", { simple: true })` to detect whether `INSERT OR IGNORE` inserted or skipped a row. This returned the wrong value inside a transaction. I caught it, diagnosed it (the correct approach is checking `RunResult.changes` from `.run()`), and told it to fix it. The idempotency data was correct the whole time — only the response counter was wrong.

**Where I corrected it:**
- The footer opacity in the preview was set with Tailwind's `opacity-90` on the outer div, which also faded the text. I noticed it looked dim and moved the opacity to an inline style on the background colour only.

---

## If this went to real production: what I'd harden first

The biggest gap is delivery reliability. Right now "send" means "insert a row in SQLite" — nothing actually reaches anyone. In production, I'd tackle this in order: first, a **transactional outbox** — write the send intent and the delivery job atomically so a crash between the two doesn't silently drop messages. Second, a **queue** (SQS, BullMQ) where each job carries its own idempotency key so retries don't re-send already-delivered messages. Third, **per-recipient status tracking** (queued → sent → bounced → complained) so you can retry failures selectively. Fourth, **bounce and complaint webhooks** to protect sender reputation — one hard-bounce on a real domain can get you blocklisted. The idempotency story already scales to Postgres with `INSERT ... ON CONFLICT DO NOTHING`; the concept is the same, just swap the database.
