import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logoutAction } from "@/app/access-actions";
import AccessCard from "@/components/site/AccessCard";
import AccessForm from "@/components/site/AccessForm";
import { getSession } from "@/lib/access/session";

export const metadata: Metadata = { title: "Ganti Kata Sandi | Portal Analitik Akademik" };

async function PasswordContent() {
  const account = await getSession();
  if (!account) redirect("/login");
  if (!account.must_change_password) redirect("/");
  return (
    <>
      <p className="mb-4 text-sm text-ink-muted">Ganti kata sandi sementara sebelum melanjutkan. Gunakan minimal 12 karakter.</p>
      <AccessForm changePassword />
      <form action={logoutAction} className="mt-4 text-center">
        <button type="submit" className="text-sm font-medium underline underline-offset-4">Keluar</button>
      </form>
    </>
  );
}

export default function PasswordPage() {
  return (
    <AccessCard title="Ganti kata sandi sementara">
      <Suspense fallback={<p className="text-sm text-ink-muted">Memuat…</p>}>
        <PasswordContent />
      </Suspense>
    </AccessCard>
  );
}
