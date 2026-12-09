import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Pool } from "pg";
import { cache } from "react";
import { databaseConnection } from "../db-connection";
import { hashPassword, verifyPassword } from "./password.mjs";
import type { AccountRole } from "./roles";
import { allDashboards, dashboardHome, type DashboardFlag } from "./dashboard-access";

const cookieName = "unpad_dashboard_session";
const sessionSeconds = 8 * 60 * 60;
const tokenPattern = /^[a-f0-9]{64}$/;
type Account = {
  id: string;
  role: AccountRole;
  faculty_code: string | null;
  faculty_label: string | null;
  display_name: string;
  dashboard_mask: number;
  must_change_password: boolean;
};

let pool: Pool | undefined;

export function getAccessPool() {
  const connectionString = process.env.DATABASE_URL_AUTH;
  if (!connectionString) throw new Error("DATABASE_URL_AUTH belum disetel.");
  return pool ??= new Pool({ ...databaseConnection(connectionString).connection, max: 3, connectionTimeoutMillis: 5000 });
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function currentToken() {
  const token = (await cookies()).get(cookieName)?.value;
  return token && tokenPattern.test(token) ? token : null;
}

export async function getSessionTokenHash() {
  const token = await currentToken();
  return token ? tokenHash(token) : null;
}

async function writeCookie(token: string) {
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });
}

export const getSession = cache(async () => {
  const hash = await getSessionTokenHash();
  if (!hash) return null;
  const { rows } = await getAccessPool().query<Account>(`
    SELECT a.id, a.role, a.faculty_code, f.label AS faculty_label, a.display_name, a.dashboard_mask, a.must_change_password
    FROM dashboard_access.sessions s
    JOIN dashboard_access.accounts a ON a.id = s.account_id
    LEFT JOIN dashboard_access.faculties f ON f.code = a.faculty_code
    WHERE s.token_hash = $1 AND s.expires_at > now() AND a.is_active
  `, [hash]);
  return rows[0] ?? null;
});

export async function requireDashboardSession(dashboard?: DashboardFlag) {
  const account = await getSession();
  if (!account) redirect("/login");
  if (account.must_change_password) redirect("/ganti-kata-sandi");
  if (account.role === "faculty" && !/^[0-9]{2}$/.test(account.faculty_code ?? "")) {
    throw new Error("Kode fakultas akun tidak valid.");
  }
  const dashboardMask = account.role === "faculty" ? account.dashboard_mask : allDashboards;
  if (dashboard !== undefined && (dashboardMask & dashboard) === 0) redirect(dashboardHome(dashboardMask));
  return { ...account, dashboardMask };
}

export async function signIn(username: string, password: string) {
  const db = getAccessPool();
  await db.query("DELETE FROM dashboard_access.login_attempts WHERE expires_at <= now()");
  const attempt = await db.query(`
    INSERT INTO dashboard_access.login_attempts (username, expires_at, attempts)
    VALUES ($1, now() + interval '10 minutes', 1)
    ON CONFLICT (username) DO UPDATE SET
      attempts = CASE WHEN login_attempts.expires_at <= now() THEN 1 ELSE login_attempts.attempts + 1 END,
      expires_at = CASE WHEN login_attempts.expires_at <= now() THEN EXCLUDED.expires_at ELSE login_attempts.expires_at END
    WHERE login_attempts.expires_at <= now() OR login_attempts.attempts < 8
    RETURNING username
  `, [username]);
  if (attempt.rowCount === 0) return null;

  const { rows: [account] } = await db.query<{ id: string; password_hash: string }>(`
    SELECT id, password_hash FROM dashboard_access.accounts WHERE username = $1 AND is_active
  `, [username]);
  const matches = await verifyPassword(password, account?.password_hash);
  if (!account || !matches) return null;

  const token = randomBytes(32).toString("hex");
  const oldToken = await currentToken();
  const { rows: [session] } = await db.query<{ must_change_password: boolean }>(`
    WITH account AS (
      SELECT id, must_change_password FROM dashboard_access.accounts
      WHERE id = $1 AND is_active AND password_hash = $2
      FOR UPDATE
    ), removed AS (
      DELETE FROM dashboard_access.sessions
      WHERE EXISTS (SELECT 1 FROM account)
        AND (token_hash = $5 OR (account_id = $1 AND expires_at <= now()))
    ), inserted AS (
      INSERT INTO dashboard_access.sessions (token_hash, account_id, expires_at)
      SELECT $3, id, now() + $4::int * interval '1 second' FROM account
      RETURNING account_id
    )
    SELECT account.must_change_password FROM account JOIN inserted ON inserted.account_id = account.id
  `, [account.id, account.password_hash, tokenHash(token), sessionSeconds, oldToken ? tokenHash(oldToken) : null]);
  if (!session) return null;
  await db.query("DELETE FROM dashboard_access.login_attempts WHERE username = $1", [username]);
  await writeCookie(token);
  return session;
}

export async function replacePassword(password: string, currentPassword?: string) {
  const oldToken = await currentToken();
  if (!oldToken) return "invalid-session";

  const db = getAccessPool();
  const oldHash = tokenHash(oldToken);
  const { rows: [account] } = await db.query<{ id: string; password_hash: string }>(`
    SELECT a.id, a.password_hash
    FROM dashboard_access.sessions s JOIN dashboard_access.accounts a ON a.id = s.account_id
    WHERE s.token_hash = $1 AND s.expires_at > now() AND a.is_active AND a.must_change_password = $2
  `, [oldHash, currentPassword === undefined]);
  if (!account) return "invalid-session";
  if (currentPassword !== undefined && !(await verifyPassword(currentPassword, account.password_hash))) {
    return "wrong-password";
  }
  if (await verifyPassword(password, account.password_hash)) return "same-password";

  const token = randomBytes(32).toString("hex");
  const newPasswordHash = await hashPassword(password);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const updated = await client.query(`
      UPDATE dashboard_access.accounts SET password_hash = $1, must_change_password = false
      WHERE id = $2 AND is_active AND must_change_password = $5 AND password_hash = $3
        AND EXISTS (
          SELECT 1 FROM dashboard_access.sessions WHERE token_hash = $4 AND account_id = $2 AND expires_at > now()
        )
    `, [newPasswordHash, account.id, account.password_hash, oldHash, currentPassword === undefined]);
    if (updated.rowCount === 0) {
      await client.query("ROLLBACK");
      return "invalid-session";
    }
    await client.query("DELETE FROM dashboard_access.sessions WHERE account_id = $1", [account.id]);
    await client.query(`
      INSERT INTO dashboard_access.sessions (token_hash, account_id, expires_at)
      VALUES ($1, $2, now() + $3::int * interval '1 second')
    `, [tokenHash(token), account.id, sessionSeconds]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  await writeCookie(token);
  return "changed";
}

export async function endSession() {
  const token = await currentToken();
  if (token) await getAccessPool().query("DELETE FROM dashboard_access.sessions WHERE token_hash = $1", [tokenHash(token)]);
  (await cookies()).delete(cookieName);
}
