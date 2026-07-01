import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT a.id, a.subject, a.body, a.created_at,
              COUNT(s.contact_id) AS recipient_count
       FROM announcements a
       LEFT JOIN sends s ON s.announcement_id = a.id
       GROUP BY a.id
       ORDER BY a.created_at DESC
       LIMIT 20`
    )
    .all();

  return NextResponse.json(rows);
}
