import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingShell, PageHeader } from "@/components/dashboard/ui";
import { getAccountDirectory } from "@/lib/access/accounts";
import AccountManager from "./AccountManager";

export const instant = false;

export const metadata: Metadata = { title: "Kelola Akun | Portal Analitik Akademik" };

async function AccountPageContent() {
  const directory = await getAccountDirectory();
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-3 sm:gap-6 sm:p-6 lg:p-8">
      <PageHeader title="Kelola Akun" />
      {directory ? (
        <AccountManager {...directory} />
      ) : (
        <p role="alert" className="rounded-card bg-surface p-5 text-sm text-ink shadow-card">
          Akses ditolak. Hanya Super Admin yang dapat mengelola akun.
        </p>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<LoadingShell />}>
      <AccountPageContent />
    </Suspense>
  );
}
