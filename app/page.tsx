import ComposeForm from "@/components/ComposeForm";

async function getSentLog() {
  // During build there's no server running, so we call the DB directly
  // rather than fetching our own API route
  try {
    const { getDb } = await import("@/lib/db");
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
      .all() as {
      id: string;
      subject: string;
      body: string;
      created_at: string;
      recipient_count: number;
    }[];
    return rows;
  } catch {
    return [];
  }
}

export default async function Home() {
  const initialLog = await getSentLog();

  return <ComposeForm initialLog={initialLog} />;
}
