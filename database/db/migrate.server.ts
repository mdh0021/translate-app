import db from "./db.server";

export function runMigrations() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      email         TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      target_lang   TEXT NOT NULL DEFAULT 'es',
      phone_number  TEXT,
      created_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id              TEXT PRIMARY KEY,
      user_id         TEXT NOT NULL REFERENCES users(id),
      recipient_phone TEXT NOT NULL,
      contact_name    TEXT,
      carrier         TEXT,
      created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id              TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id),
      direction       TEXT NOT NULL CHECK(direction IN ('outgoing','incoming')),
      body_en         TEXT NOT NULL,
      body_translated TEXT,
      target_lang     TEXT NOT NULL,
      sent_at         INTEGER NOT NULL,
      twilio_sid      TEXT
    );
  `);

  // Add carrier column to existing databases that don't have it yet
  const cols = db.pragma("table_info(conversations)") as { name: string }[];
  if (!cols.some((c) => c.name === "carrier")) {
    db.exec("ALTER TABLE conversations ADD COLUMN carrier TEXT;");
  }
}
