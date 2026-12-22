export function LoadingIndicator({
  message = "Memuat data dashboard…",
  detail = "Mohon tunggu sebentar",
}: {
  message?: string;
  detail?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex flex-col items-center gap-3 text-center select-none"
    >
      <span
        aria-hidden="true"
        className="size-10 animate-spin rounded-full border-[3.5px] border-primary-light/80 border-t-primary-accent"
      />
      <div>
        <p className="text-sm sm:text-base font-bold text-ink leading-snug">{message}</p>
        {detail && <p className="mt-0.5 text-xs font-medium text-ink-muted leading-snug">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Latar putih bersih dengan preview kotak-kotak section dashboard + animasi loading
 * tanpa border di tengah area yang terlihat.
 */
export function DashboardLoadingView({
  message = "Memuat data dashboard…",
  detail = "Mohon tunggu sebentar",
}: {
  message?: string;
  detail?: string;
}) {
  return (
    <div className="relative h-full min-h-[calc(100vh-73px)] sm:min-h-[calc(100vh-88px)] w-full bg-surface">
      {/* Preview section dashboard bernuansa putih bersih */}
      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 sm:gap-6 overflow-hidden p-3 sm:p-6 lg:p-8 opacity-75"
      >
        {/* Preview Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="h-9 sm:h-11 w-48 sm:w-64 animate-pulse rounded-lg border border-border/70 bg-surface-alt/70" />
          <div className="hidden sm:block h-4 w-44 animate-pulse rounded bg-surface-alt/70" />
        </div>

        {/* Preview Filter Bar */}
        <div className="h-24 sm:h-28 animate-pulse rounded-card border border-border/70 bg-surface-alt/55" />

        {/* Preview KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              className="h-20 sm:h-24 animate-pulse rounded-card border border-border/70 bg-surface-alt/55"
            />
          ))}
        </div>

        {/* Preview Section Charts / Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="h-64 animate-pulse rounded-panel border border-border/70 bg-surface-alt/55 lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-panel border border-border/70 bg-surface-alt/55" />
        </div>

        {/* Preview Table Section */}
        <div className="h-56 animate-pulse rounded-panel border border-border/70 bg-surface-alt/55" />
      </div>

      {/* Animasi loading + keterangan tanpa border di tengah viewport kanan */}
      <div className="pointer-events-none absolute inset-0">
        <div className="sticky top-[73px] sm:top-[88px] flex h-[calc(100vh-73px)] sm:h-[calc(100vh-88px)] items-center justify-center px-4">
          <LoadingIndicator message={message} detail={detail} />
        </div>
      </div>
    </div>
  );
}
