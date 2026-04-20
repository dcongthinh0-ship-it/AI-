import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { Pool } from "pg";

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
  count: number | string;
};

export type WaitlistStorageDriver = "sqlite" | "postgres";

export type WaitlistRecord = WaitlistInput & {
  id: number;
  createdAt: string;
};

let postgresPool: Pool | undefined;
let postgresSchemaPromise: Promise<void> | undefined;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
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

export function getWaitlistStorageDriver(): WaitlistStorageDriver {
  const configuredDriver = process.env.WAITLIST_STORAGE_DRIVER?.trim().toLowerCase();

  if (configuredDriver === "postgres" || configuredDriver === "sqlite") {
    return configuredDriver;
  }

  return process.env.DATABASE_URL ? "postgres" : "sqlite";
}

function getDatabasePath(): string {
  const configuredPath = process.env.WAITLIST_DB_PATH?.trim();
  if (!configuredPath) {
    return join(process.cwd(), "data", "relayops.sqlite");
  }

  return configuredPath.startsWith("/")
    ? configuredPath
    : join(/* turbopackIgnore: true */ process.cwd(), configuredPath);
}

function initializeSqliteDatabase(db: DatabaseSync): void {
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

function withSqliteDatabase<T>(callback: (db: DatabaseSync) => T): T {
  const databasePath = getDatabasePath();
  mkdirSync(dirname(databasePath), { recursive: true });

  const db = new DatabaseSync(databasePath);
  initializeSqliteDatabase(db);

  try {
    return callback(db);
  } finally {
    db.close();
  }
}

function shouldUsePostgresSsl(connectionString: string): boolean {
  const explicitMode = process.env.DATABASE_SSL_MODE?.trim().toLowerCase();
  if (explicitMode === "disable") {
    return false;
  }

  if (explicitMode === "require") {
    return true;
  }

  return !/localhost|127\.0\.0\.1/.test(connectionString);
}

function getPostgresPool(): Pool {
  if (postgresPool) {
    return postgresPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL must be set when WAITLIST_STORAGE_DRIVER=postgres.");
  }

  postgresPool = new Pool({
    connectionString,
    ssl: shouldUsePostgresSsl(connectionString)
      ? { rejectUnauthorized: false }
      : undefined,
  });

  return postgresPool;
}

async function ensurePostgresSchema(): Promise<void> {
  if (postgresSchemaPromise) {
    return postgresSchemaPromise;
  }

  const pool = getPostgresPool();
  postgresSchemaPromise = pool
    .query(`
      CREATE TABLE IF NOT EXISTS waitlist (
        id BIGSERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        company TEXT NOT NULL,
        use_case TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL
      )
    `)
    .then(() => undefined);

  return postgresSchemaPromise;
}

export async function getWaitlistCount(): Promise<number> {
  if (getWaitlistStorageDriver() === "postgres") {
    await ensurePostgresSchema();
    const result = await getPostgresPool().query<CountRow>(
      "SELECT COUNT(*) AS count FROM waitlist",
    );
    return Number(result.rows[0]?.count ?? 0);
  }

  return withSqliteDatabase((db) => {
    const row = db.prepare("SELECT COUNT(*) AS count FROM waitlist").get() as
      | CountRow
      | undefined;
    return Number(row?.count ?? 0);
  });
}

export async function listWaitlistEntries(limit?: number): Promise<WaitlistRecord[]> {
  if (getWaitlistStorageDriver() === "postgres") {
    await ensurePostgresSchema();

    const result =
      typeof limit === "number"
        ? await getPostgresPool().query<WaitlistRow>(
            `
              SELECT id, name, email, company, use_case, created_at
              FROM waitlist
              ORDER BY created_at DESC
              LIMIT $1
            `,
            [limit],
          )
        : await getPostgresPool().query<WaitlistRow>(
            `
              SELECT id, name, email, company, use_case, created_at
              FROM waitlist
              ORDER BY created_at DESC
            `,
          );

    return result.rows.map(mapWaitlistRow);
  }

  return withSqliteDatabase((db) => {
    const rows =
      typeof limit === "number"
        ? (db
            .prepare(
              `
                SELECT id, name, email, company, use_case, created_at
                FROM waitlist
                ORDER BY datetime(created_at) DESC
                LIMIT ?
              `,
            )
            .all(limit) as WaitlistRow[])
        : (db
            .prepare(
              `
                SELECT id, name, email, company, use_case, created_at
                FROM waitlist
                ORDER BY datetime(created_at) DESC
              `,
            )
            .all() as WaitlistRow[]);

    return rows.map(mapWaitlistRow);
  });
}

export async function listRecentWaitlistEntries(limit = 10): Promise<WaitlistRecord[]> {
  return listWaitlistEntries(limit);
}

export async function createWaitlistEntry(input: WaitlistInput): Promise<WaitlistRecord> {
  const createdAt = new Date().toISOString();
  const email = normalizeEmail(input.email);

  if (getWaitlistStorageDriver() === "postgres") {
    await ensurePostgresSchema();
    const result = await getPostgresPool().query<WaitlistRow>(
      `
        INSERT INTO waitlist (name, email, company, use_case, created_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, company, use_case, created_at
      `,
      [input.name, email, input.company, input.useCase, createdAt],
    );

    const row = result.rows[0];
    if (!row) {
      throw new Error("Saved waitlist entry could not be read back.");
    }

    return mapWaitlistRow(row);
  }

  return withSqliteDatabase((db) => {
    db.prepare(
      `
        INSERT INTO waitlist (name, email, company, use_case, created_at)
        VALUES (?, ?, ?, ?, ?)
      `,
    ).run(input.name, email, input.company, input.useCase, createdAt);

    const row = db
      .prepare(
        `
          SELECT id, name, email, company, use_case, created_at
          FROM waitlist
          WHERE email = ?
          LIMIT 1
        `,
      )
      .get(email) as WaitlistRow | undefined;

    if (!row) {
      throw new Error("Saved waitlist entry could not be read back.");
    }

    return mapWaitlistRow(row);
  });
}

export function isDuplicateWaitlistError(error: unknown): boolean {
  if (!error) {
    return false;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    return true;
  }

  return (
    error instanceof Error &&
    error.message.toLowerCase().includes("unique constraint failed")
  );
}
