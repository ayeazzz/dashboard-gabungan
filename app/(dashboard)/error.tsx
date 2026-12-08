"use client";

export default function DashboardError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="m-4 rounded-card bg-surface p-5 shadow-card sm:m-8">
      <h2 className="text-base font-semibold text-ink">Data dashboard gagal dimuat</h2>
      <p className="mt-1 text-sm text-ink-muted">Coba muat ulang dalam beberapa saat.</p>
      <button type="button" onClick={retry} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-ink">
        Muat ulang
      </button>
    </div>
  );
}
