"use server";

import { redirect } from "next/navigation";
import { endSession, replacePassword, signIn } from "@/lib/access/session";
import { usernamePattern } from "@/lib/access/roles";

const invalidCredentials = "Username atau kata sandi salah, atau batas percobaan tercapai.";
const unavailable = "Layanan akun sedang tidak tersedia. Coba lagi nanti.";

export async function loginAction(_: string | null, data: FormData) {
  const input = data.get("username");
  const password = data.get("password");
  const username = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (!usernamePattern.test(username) ||
      typeof password !== "string" || !password || password.length > 128) {
    return invalidCredentials;
  }

  let session;
  try {
    session = await signIn(username, password);
  } catch {
    return unavailable;
  }
  if (!session) return invalidCredentials;
  redirect(session.must_change_password ? "/ganti-kata-sandi" : "/");
}

async function changePassword(data: FormData, fromProfile: boolean) {
  const password = data.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return "Gunakan 12 hingga 128 karakter.";
  }
  if (password !== data.get("confirmation")) return "Konfirmasi kata sandi tidak cocok.";
  const current = data.get("currentPassword");
  if (fromProfile && (typeof current !== "string" || current.length === 0 || current.length > 128)) {
    return "Isi kata sandi saat ini.";
  }

  let result;
  try {
    result = await replacePassword(password, fromProfile ? current as string : undefined);
  } catch {
    return unavailable;
  }
  if (result === "wrong-password") return "Kata sandi saat ini salah.";
  if (result === "same-password") return "Gunakan kata sandi baru yang berbeda.";
  if (result === "changed") redirect(fromProfile ? "/profil?kataSandi=diubah" : "/");
  redirect("/login");
}

export async function changePasswordAction(_: string | null, data: FormData) {
  return changePassword(data, false);
}

export async function changeOwnPasswordAction(_: string | null, data: FormData) {
  return changePassword(data, true);
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
