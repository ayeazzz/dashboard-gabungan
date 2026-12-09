import "server-only";
import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { hashPassword } from "./password.mjs";
import type { AccountRole } from "./roles";
import { getAccessPool, getSession, getSessionTokenHash, requireDashboardSession } from "./session";

export type ManagedAccount = {
  id: string;
  username: string;
  display_name: string;
  role: AccountRole;
  faculty_code: string | null;
  dashboard_mask: number;
  is_active: boolean;
};

export type AccountFaculty = { code: string; label: string };

type Profile = { displayName: string; role: AccountRole; facultyCode: string | null; dashboardMask: number };

export type AccountChange =
  | { kind: "create"; profile: Profile; username: string }
  | { kind: "update"; profile: Profile; id: string }
  | { kind: "reset"; id: string }
  | { kind: "status"; id: string; active: boolean };

export class AccountManagementError extends Error {}

export async function getAccountDirectory() {
  const account = await requireDashboardSession();
  if (account.role !== "super_admin") return null;

  const db = getAccessPool();
  const [accounts, faculties] = await Promise.all([
    db.query<ManagedAccount>(`
      SELECT id, username, display_name, role, faculty_code, dashboard_mask, is_active
      FROM dashboard_access.accounts
      ORDER BY is_active DESC, username
    `),
    db.query<AccountFaculty>("SELECT code, label FROM dashboard_access.faculties ORDER BY code"),
  ]);
  return { accounts: accounts.rows, faculties: faculties.rows, currentAccountId: account.id };
}

async function verifyFaculty(client: PoolClient, code: string | null) {
  if (!code) return;
  const result = await client.query("SELECT 1 FROM dashboard_access.faculties WHERE code = $1", [code]);
  if (result.rowCount === 0) throw new AccountManagementError("Pilih fakultas yang tersedia.");
}

async function applyChange(client: PoolClient, actorId: string, change: AccountChange) {
  if (change.kind === "create") {
    const { username, profile } = change;
    await verifyFaculty(client, profile.facultyCode);
    const password = randomBytes(18).toString("base64url");
    const passwordHash = await hashPassword(password);
    const inserted = await client.query(`
      INSERT INTO dashboard_access.accounts (username, display_name, role, faculty_code, password_hash, dashboard_mask)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (username) DO NOTHING
      RETURNING id
    `, [username, profile.displayName, profile.role, profile.facultyCode, passwordHash, profile.dashboardMask]);
    if (inserted.rowCount === 0) throw new AccountManagementError("Username sudah digunakan.");
    return { message: "Akun dibuat.", password, username };
  }

  const { rows: [target] } = await client.query<Pick<ManagedAccount, "id" | "username" | "role" | "is_active">>(`
    SELECT id, username, role, is_active FROM dashboard_access.accounts WHERE id = $1
  `, [change.id]);
  if (!target) throw new AccountManagementError("Akun tidak ditemukan.");

  const isRevokingAdmin = (change.kind === "update" && change.profile.role !== "super_admin")
    || (change.kind === "status" && !change.active);
  if (target.is_active && target.role === "super_admin" && isRevokingAdmin) {
    const otherAdmin = await client.query(`
      SELECT 1 FROM dashboard_access.accounts
      WHERE is_active AND role = 'super_admin' AND id <> $1
      LIMIT 1
    `, [target.id]);
    if (otherAdmin.rowCount === 0) {
      throw new AccountManagementError("Minimal harus ada satu Super Admin aktif.");
    }
  }

  if (change.kind === "update") {
    const { profile } = change;
    await verifyFaculty(client, profile.facultyCode);
    await client.query(`
      UPDATE dashboard_access.accounts SET display_name = $1, role = $2, faculty_code = $3, dashboard_mask = $4 WHERE id = $5
    `, [profile.displayName, profile.role, profile.facultyCode, profile.dashboardMask, target.id]);
    return { message: "Perubahan akun disimpan.", leavePage: target.id === actorId && profile.role !== "super_admin" };
  }

  if (change.kind === "status") {
    await client.query("UPDATE dashboard_access.accounts SET is_active = $1 WHERE id = $2", [change.active, target.id]);
    if (!change.active) {
      await client.query("DELETE FROM dashboard_access.sessions WHERE account_id = $1", [target.id]);
    }
    return {
      message: change.active ? "Akun diaktifkan." : "Akun dinonaktifkan.",
      leavePage: target.id === actorId && !change.active,
    };
  }

  const password = randomBytes(18).toString("base64url");
  const passwordHash = await hashPassword(password);
  await client.query(`
    UPDATE dashboard_access.accounts SET password_hash = $1, must_change_password = true WHERE id = $2
  `, [passwordHash, target.id]);
  await client.query("DELETE FROM dashboard_access.sessions WHERE account_id = $1", [target.id]);
  await client.query("DELETE FROM dashboard_access.login_attempts WHERE username = $1", [target.username]);
  return {
    message: "Kata sandi sementara dibuat.",
    password,
    username: target.username,
    mustSignIn: target.id === actorId,
  };
}

export async function changeAccount(change: AccountChange) {
  const session = await getSession();
  if (session?.role !== "super_admin" || session.must_change_password) {
    throw new AccountManagementError("Akses ditolak. Hanya Super Admin yang dapat mengelola akun.");
  }
  const hash = await getSessionTokenHash();
  if (!hash) throw new AccountManagementError("Akses ditolak. Hanya Super Admin yang dapat mengelola akun.");

  const client = await getAccessPool().connect();
  try {
    await client.query("BEGIN");
    // Serialize account mutations before checking the actor and the last active Super Admin.
    await client.query("LOCK TABLE dashboard_access.accounts IN SHARE ROW EXCLUSIVE MODE");
    const { rows: [actor] } = await client.query<{ id: string }>(`
      SELECT a.id FROM dashboard_access.sessions s
      JOIN dashboard_access.accounts a ON a.id = s.account_id
      WHERE s.token_hash = $1 AND s.expires_at > now()
        AND a.is_active AND a.role = 'super_admin' AND NOT a.must_change_password
    `, [hash]);
    if (!actor) throw new AccountManagementError("Akses ditolak. Hanya Super Admin yang dapat mengelola akun.");

    const result = await applyChange(client, actor.id, change);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
