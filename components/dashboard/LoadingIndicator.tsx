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
