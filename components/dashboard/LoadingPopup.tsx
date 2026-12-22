"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import { DashboardLoadingView } from "./LoadingIndicator";

type LoadingEntry = {
  message: string;
  detail: string;
};

type SetEntryFn = (id: string, entry: LoadingEntry | null) => void;

const ActiveLoadingContext = createContext<LoadingEntry | null>(null);
const SetLoadingContext = createContext<SetEntryFn | null>(null);

export function DashboardLoadingProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Map<string, LoadingEntry>>(() => new Map());

  const setEntry = useCallback<SetEntryFn>((id, entry) => {
    setEntries((prev) => {
      const current = prev.get(id);
      if (entry === null) {
        if (!current) return prev;
        const next = new Map(prev);
        next.delete(id);
        return next;
      }
      if (current && current.message === entry.message && current.detail === entry.detail) {
        return prev;
      }
      const next = new Map(prev);
      next.set(id, entry);
      return next;
    });
  }, []);

  // Ambil entri terbaru yang aktif (jika ada beberapa sekaligus).
  let active: LoadingEntry | null = null;
  for (const entry of entries.values()) active = entry;

  return (
    <SetLoadingContext.Provider value={setEntry}>
      <ActiveLoadingContext.Provider value={active}>
        {children}
      </ActiveLoadingContext.Provider>
    </SetLoadingContext.Provider>
  );
}

/**
 * Overlay loading khusus area konten kanan (dashboard), sehingga Navbar dan Sidebar
 * tetap tajam dan bisa diklik untuk berpindah halaman kapan saja.
 */
export function DashboardLoadingOverlay() {
  const active = useContext(ActiveLoadingContext);
  if (!active) return null;

  return (
    <div className="absolute inset-0 z-20 overflow-hidden bg-surface">
      <DashboardLoadingView message={active.message} detail={active.detail} />
    </div>
  );
}

/**
 * Pemicu loading dari FilterBar atau Sidebar; menampilkan overlay blur hanya pada
 * area konten kanan melalui DashboardLoadingProvider.
 */
export function LoadingPopup({
  visible,
  message = "Memuat data dashboard…",
  detail = "Mohon tunggu sebentar",
}: {
  visible: boolean;
  message?: string;
  detail?: string;
}) {
  const id = useId();
  const setEntry = useContext(SetLoadingContext);

  useEffect(() => {
    if (!setEntry) return;
    if (visible) {
      setEntry(id, { message, detail });
    } else {
      setEntry(id, null);
    }
    return () => {
      setEntry(id, null);
    };
  }, [setEntry, id, visible, message, detail]);

  return null;
}
