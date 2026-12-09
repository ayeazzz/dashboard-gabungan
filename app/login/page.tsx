import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AccessCard from "@/components/site/AccessCard";
import AccessForm from "@/components/site/AccessForm";
import { getSession } from "@/lib/access/session";

export const metadata: Metadata = { title: "Masuk | Portal Analitik Akademik" };

async function LoginContent() {
  const account = await getSession();
  if (account) redirect(account.must_change_password ? "/ganti-kata-sandi" : "/");
  return <AccessForm />;
}

export default function LoginPage() {
  return (
    <AccessCard title="Masuk ke Portal Analitik Akademik" showPortalHeader>
      <Suspense fallback={<p className="text-sm text-ink-muted">Memuat…</p>}>
        <LoginContent />
      </Suspense>
    </AccessCard>
  );
}
