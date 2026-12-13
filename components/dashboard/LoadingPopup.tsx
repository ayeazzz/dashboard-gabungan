export function LoadingPopup({
  visible,
  message = "Memuat data dashboard…",
  detail = "Mohon tunggu sebentar",
}: {
  visible: boolean;
  message?: string;
  detail?: string;
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:right-5 sm:bottom-5 sm:justify-end"
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-card border border-primary/60 bg-surface/95 px-4 py-3 shadow-lg backdrop-blur-sm">
        <span
          aria-hidden="true"
          className="size-5 shrink-0 animate-spin rounded-full border-2 border-primary-light border-t-primary-accent"
        />
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-ink leading-tight">{message}</p>
          <p className="text-[11px] text-ink-muted leading-tight mt-0.5">{detail}</p>
        </div>
      </div>
    </div>
  );
}
