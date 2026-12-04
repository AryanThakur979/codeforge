import { neon, NeonQueryFunction } from "@neondatabase/serverless";

let cachedClient: NeonQueryFunction<false, false> | null = null;
let cachedConnString = "";
let schemaReadyPromise: Promise<void> | null = null;

function getConnectionString(): string {
  return (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "");
}

export function isDatabaseConfigured(): boolean {
  return getConnectionString().length > 0;
}

/**
 * Returns a reusable Neon HTTP serverless SQL client, or null if DATABASE_URL is missing.
 */
export function getDbClient(): NeonQueryFunction<false, false> | null {
  const connStr = getConnectionString();
  if (!connStr) return null;

  if (!cachedClient || cachedConnString !== connStr) {
    cachedClient = neon(connStr);
    cachedConnString = connStr;
    schemaReadyPromise = null;
  }
  return cachedClient;
}

/**
 * Automatically creates required tables on first database access (no manual migrations).
 */
export async function ensureSchema(): Promise<boolean> {
  const sql = getDbClient();
  if (!sql) return false;

  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql.query(`
        CREATE TABLE IF NOT EXISTS users (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          provider text NOT NULL,
          provider_account_id text NOT NULL,
          name text,
          email text,
          image text,
          created_at timestamptz DEFAULT now(),
          last_login_at timestamptz,
          UNIQUE (provider, provider_account_id)
        );
      `);

      await sql.query(`
        CREATE TABLE IF NOT EXISTS user_progress (
          user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          data jsonb NOT NULL,
          version int NOT NULL DEFAULT 1,
          updated_at timestamptz DEFAULT now()
        );
      `);
    })().catch((err) => {
      // Reset cached promise so next request can retry if transient cold error occurred
      schemaReadyPromise = null;
      throw err;
    });
  }

  await schemaReadyPromise;
  return true;
}

/**
 * Generic parameterized query helper reusable across features (progress, feedback, likes, admin).
 */
export async function queryRows<T = Record<string, any>>(
  sqlText: string,
  params: any[] = []
): Promise<T[]> {
  const ready = await ensureSchema();
  const sql = getDbClient();
  if (!ready || !sql) {
    throw new Error("Database is not configured.");
  }
  const rows = await sql.query(sqlText, params);
  return rows as T[];
}

export interface DbUserRecord {
  id: string;
  provider: string;
  provider_account_id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  created_at: string;
  last_login_at: string | null;
}

/**
 * Upsert an OAuth user uniquely by (provider, provider_account_id).
 * Never auto-links separate providers by email.
 */
export async function upsertOAuthUser(input: {
  provider: string;
  providerAccountId: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;

  const rows = await queryRows<{ id: string }>(
    `
    INSERT INTO users (provider, provider_account_id, name, email, image, last_login_at)
    VALUES ($1, $2, $3, $4, $5, now())
    ON CONFLICT (provider, provider_account_id)
    DO UPDATE SET
      name = COALESCE(EXCLUDED.name, users.name),
      email = COALESCE(EXCLUDED.email, users.email),
      image = COALESCE(EXCLUDED.image, users.image),
      last_login_at = now()
    RETURNING id;
    `,
    [
      input.provider,
      input.providerAccountId,
      input.name ?? null,
      input.email ?? null,
      input.image ?? null,
    ]
  );

  return rows[0]?.id || null;
}

export async function getUserById(userId: string): Promise<DbUserRecord | null> {
  if (!isDatabaseConfigured()) return null;
  const rows = await queryRows<DbUserRecord>(
    `
    SELECT id, provider, provider_account_id, name, email, image, created_at, last_login_at
    FROM users
    WHERE id = $1
    LIMIT 1;
    `,
    [userId]
  );
  return rows[0] || null;
}

export async function deleteUserById(userId: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const rows = await queryRows<{ id: string }>(
    `DELETE FROM users WHERE id = $1 RETURNING id;`,
    [userId]
  );
  return rows.length > 0;
}
