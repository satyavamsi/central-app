import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type SendRequest = {
  announcement_id: string;
  subject: string;
  body: string;
  recipient_ids: string[];
};

export async function POST(req: NextRequest) {
  const { announcement_id, subject, body, recipient_ids } =
    (await req.json()) as SendRequest;

  if (!announcement_id || !subject || !body || !Array.isArray(recipient_ids)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (recipient_ids.length === 0) {
    return NextResponse.json({ error: "No recipients selected" }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();

  // First writer wins — subsequent calls with the same announcement_id are no-ops
  const insertAnnouncement = db.prepare(`
    INSERT OR IGNORE INTO announcements (id, subject, body, created_at)
    VALUES (?, ?, ?, ?)
  `);

  const insertSend = db.prepare(`
    INSERT OR IGNORE INTO sends (announcement_id, contact_id, sent_at)
    VALUES (?, ?, ?)
  `);

  // Run everything in a single transaction so a crash mid-loop can't leave partial state
  const run = db.transaction((ids: string[]) => {
    insertAnnouncement.run(announcement_id, subject, body, now);

    let queued = 0;
    let already_sent = 0;

    for (const contact_id of ids) {
      // RunResult.changes is 1 if the row was inserted, 0 if INSERT OR IGNORE skipped it
      const { changes } = insertSend.run(announcement_id, contact_id, now);
      if (changes === 1) {
        queued++;
      } else {
        already_sent++;
      }
    }

    return { queued, already_sent };
  });

  const result = run(recipient_ids);

  return NextResponse.json({
    announcement_id,
    queued: result.queued,
    already_sent: result.already_sent,
  });
}
