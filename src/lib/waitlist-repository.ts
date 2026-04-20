import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { WaitlistInput } from "./waitlist";

type WaitlistRow = {
  id: number;
  name: string;
  email: string;
  company: string;
  use_case: string;
  created_at: string;
};

type CountRow = {
  count: number;
};

export type WaitlistRecord = WaitlistInput & {
  id: number;
  createdAt: string;
};

function getDatabasePath(): string {
  const configuredPath = process.env.WAITLIST_DB_PATH?.trim();
  if (!configuredPath) {
    return join(process.cwd(), "data", "relayops.sqlite");
  }

  return configuredPath.startsWith("/")
    ? configuredPath
    : join(/* turbopackIgnore: true */ process.cwd(), configuredPath);
}

function initializeDatabase(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      company TEXT NOT NULL,
      use_case TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);
}

function withDatabase<T>(callback: (db: DatabaseSync) => T): T {
  const databasePath = getDatabasePath();
  mkdirSync(dirname(databasePath), { recursive: true });

  const db = new DatabaseSync(databasePath);
  initializeDatabase(db);

  try {
    return callback(db);
  } finally {
    db.close();
  }
}

function mapWaitlistRow(row: WaitlistRow): WaitlistRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    useCase: row.use_case,
    createdAt: row.created_at,
  };
}

export function getWaitlistCount(): number {
  return withDatabase((db) => {
    const row = db.prepare("SELECT COUNT(*) AS count FROM waitlist").get() as
      | CountRow
      | undefined;
    return Number(row?.count ?? 0);
  });
}

export function listRecentWaitlistEntries(limit = 10): WaitlistRecord[] {
  return withDatabase((db) => {
    const rows = db
      .prepare(
        `
          SELECT id, name, email, company, use_case, created_at
          FROM waitlist
          ORDER BY datetime(created_at) DESC
          LIMIT ?
        `,
      )
      .all(limit) as WaitlistRow[];

    return rows.map(mapWaitlistRow);
  });
}

export function createWaitlistEntry(input: WaitlistInput): WaitlistRecord {
  const createdAt = new Date().toISOString();

  return withDatabase((db) => {
    db.prepare(
      `
        INSERT INTO waitlist (name, email, company, use_case, created_at)
        VALUES (?, ?, ?, ?, ?)
      `,
    ).run(input.name, input.email.toLowerCase(), input.company, input.useCase, createdAt);

    const row = db
      .prepare(
        `
          SELECT id, name, email, company, use_case, created_at
          FROM waitlist
          WHERE email = ?
          LIMIT 1
        `,
      )
      .get(input.email.toLowerCase()) as WaitlistRow | undefined;

    if (!row) {
      throw new Error("Saved waitlist entry could not be read back.");
    }

    return mapWaitlistRow(row);
  });
}

export function isDuplicateWaitlistError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.toLowerCase().includes("unique constraint failed")
  );
}
