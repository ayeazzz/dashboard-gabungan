"use server";

import { redirect } from "next/navigation";
import { endSession, replaceTemporaryPassword, signIn } from "@/lib/access/session";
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

export async function changePasswordAction(_: string | null, data: FormData) {
  const password = data.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return "Gunakan 12 hingga 128 karakter.";
  }
  if (password !== data.get("confirmation")) return "Konfirmasi kata sandi tidak cocok.";

  let result;
  try {
    result = await replaceTemporaryPassword(password);
  } catch {
    return unavailable;
  }
  if (result === "same-password") return "Gunakan kata sandi yang berbeda dari kata sandi sementara.";
  redirect(result === "changed" ? "/" : "/login");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
