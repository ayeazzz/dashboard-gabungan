"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AccountManagementError, changeAccount, type AccountChange } from "@/lib/access/accounts";
import { roleLabels, usernamePattern, type AccountRole } from "@/lib/access/roles";
import { allDashboards, dashboardAccess } from "@/lib/access/dashboard-access";

export type AccountActionState =
  | { error: string }
  | { message: string; username?: string; password?: string; mustSignIn?: boolean }
  | null;

function textField(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function readChange(data: FormData): AccountChange {
  const kind = textField(data, "kind");
  const id = textField(data, "id");
  if (kind !== "create" && (!/^[1-9][0-9]{0,18}$/.test(id) || BigInt(id) > BigInt("9223372036854775807"))) {
    throw new AccountManagementError("Akun tidak valid.");
  }

  if (kind === "reset") return { kind, id };
  if (kind === "status") {
    const active = textField(data, "active");
    if (active === "true" || active === "false") return { kind, id, active: active === "true" };
  }
  if (kind !== "create" && kind !== "update") throw new AccountManagementError("Tindakan tidak valid.");

  const displayName = textField(data, "displayName");
  if (!displayName || displayName.length > 100 || displayName.includes("\0")) {
    throw new AccountManagementError("Isi nama dengan maksimal 100 karakter.");
  }
  const role = textField(data, "role");
  if (!Object.hasOwn(roleLabels, role)) throw new AccountManagementError("Pilih role yang tersedia.");
  const facultyCode = role === "faculty" ? textField(data, "facultyCode") : null;
  if (role === "faculty" && !/^[0-9]{2}$/.test(facultyCode ?? "")) {
    throw new AccountManagementError("Pilih fakultas untuk akun ini.");
  }
  const selected = data.getAll("dashboard");
  const dashboardMask = role === "faculty"
    ? dashboardAccess.reduce((mask, { flag }) => selected.includes(String(flag)) ? mask | flag : mask, 0)
    : allDashboards;
  const profile = { displayName, role: role as AccountRole, facultyCode, dashboardMask };
  if (kind === "update") return { kind, id, profile };

  const username = textField(data, "username").toLowerCase();
  if (!usernamePattern.test(username)) {
    throw new AccountManagementError("Username harus berisi 3–64 karakter. Gunakan huruf, angka, titik, garis bawah, atau tanda hubung.");
  }
  return { kind, username, profile };
}

export async function manageAccountAction(_: AccountActionState, data: FormData): Promise<AccountActionState> {
  let change;
  let result;
  try {
    change = readChange(data);
    result = await changeAccount(change);
  } catch (error) {
    return {
      error: error instanceof AccountManagementError ? error.message : "Perubahan akun gagal disimpan. Coba lagi.",
    };
  }

  if (result.leavePage) {
    revalidatePath("/", "layout");
    redirect("/");
  }
  // A reset leaves the table unchanged. Keep the response with the one-time password visible.
  if (change.kind !== "reset") revalidatePath("/kelola-akun");
  const { message, username, password, mustSignIn } = result;
  return { message, username, password, mustSignIn };
}
