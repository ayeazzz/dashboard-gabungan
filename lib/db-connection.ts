import type { PoolConfig } from "pg";

export function databaseConnection(rawUrl: string, allowLegacySsl = false) {
  const url = new URL(rawUrl);
  const isSupabase = url.hostname.endsWith(".supabase.com") || url.hostname.endsWith(".supabase.co");
  const connection: Pick<PoolConfig, "connectionString" | "ssl"> = { connectionString: rawUrl };

  if (isSupabase) {
    const ca = process.env.SUPABASE_DB_CA?.trim().replace(/\\n/g, "\n");
    if (ca) {
      // pg's URI SSL settings override the ssl object, so the environment CA takes precedence.
      for (const key of ["ssl", "sslmode", "sslrootcert"]) url.searchParams.delete(key);
      connection.connectionString = url.href;
      connection.ssl = { ca, rejectUnauthorized: true };
    } else if (allowLegacySsl && url.searchParams.get("sslmode") !== "verify-full") {
      url.searchParams.delete("sslmode");
      connection.connectionString = url.href;
      connection.ssl = { rejectUnauthorized: false };
    }
  }

  return { connection, isSupabase };
}
