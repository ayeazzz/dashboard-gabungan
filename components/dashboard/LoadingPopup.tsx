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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 px-4 backdrop-blur-[1px]"
    >
      <div className="flex flex-col items-center gap-3 rounded-panel border border-primary/60 bg-surface px-7 py-5 text-center shadow-xl">
        <span
          aria-hidden="true"
          className="size-8 animate-spin rounded-full border-[3px] border-primary-light border-t-primary-accent"
        />
        <div>
          <p className="text-sm sm:text-base font-bold text-ink leading-snug">{message}</p>
          <p className="mt-0.5 text-xs text-ink-muted leading-snug">{detail}</p>
        </div>
      </div>
    </div>
  );
}
