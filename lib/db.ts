import Database from "better-sqlite3";
import path from "path";

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  const dbPath = path.join(process.cwd(), "db.sqlite");
  _db = new Database(dbPath);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");

  _db.exec(`
    CREATE TABLE IF NOT EXISTS announcements (
      id          TEXT PRIMARY KEY,
      subject     TEXT NOT NULL,
      body        TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sends (
      announcement_id  TEXT NOT NULL REFERENCES announcements(id),
      contact_id       TEXT NOT NULL,
      sent_at          TEXT NOT NULL,
      PRIMARY KEY (announcement_id, contact_id)
    );
  `);

  return _db;
}
