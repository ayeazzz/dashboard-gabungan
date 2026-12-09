import { Suspense } from "react";
import AccessForm from "@/components/site/AccessForm";
import { LoadingShell, PageHeader } from "@/components/dashboard/ui";
import { requireDashboardSession } from "@/lib/access/session";

export const instant = false;

async function ProfileContent({ searchParams }: { searchParams: PageProps<"/profil">["searchParams"] }) {
  const account = await requireDashboardSession();
  const { kataSandi } = await searchParams;
  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-3 sm:p-6 lg:p-8">
      <PageHeader title="Profil" note={account.display_name} />
      {account.dashboardMask === 0 && <p className="text-sm text-ink-muted">Belum ada dashboard yang diizinkan untuk akun ini.</p>}
      <section className="w-full max-w-md rounded-card bg-surface p-5 shadow-card">
        <h2 className="mb-4 text-base font-bold text-ink">Ganti kata sandi</h2>
        {kataSandi === "diubah" && <p role="status" className="mb-4 text-sm text-emerald-800">Kata sandi berhasil diubah.</p>}
        <AccessForm fromProfile />
      </section>
    </div>
  );
}

export default function ProfilePage({ searchParams }: PageProps<"/profil">) {
  return (
    <Suspense fallback={<LoadingShell />}>
      <ProfileContent searchParams={searchParams} />
    </Suspense>
  );
}
