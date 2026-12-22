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
import { LoadingIndicator } from "./LoadingIndicator";

type LoadingEntry = {
  message: string;
  detail: string;
};

type LoadingContextValue = {
  active: LoadingEntry | null;
  setEntry: (id: string, entry: LoadingEntry | null) => void;
};

const DashboardLoadingContext = createContext<LoadingContextValue | null>(null);

export function DashboardLoadingProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Map<string, LoadingEntry>>(() => new Map());

  const setEntry = useCallback((id: string, entry: LoadingEntry | null) => {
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
    <DashboardLoadingContext.Provider value={{ active, setEntry }}>
      {children}
    </DashboardLoadingContext.Provider>
  );
}

/**
 * Overlay loading khusus area konten kanan (dashboard), sehingga Navbar dan Sidebar
 * tetap tajam dan bisa diklik untuk berpindah halaman kapan saja.
 */
export function DashboardLoadingOverlay() {
  const ctx = useContext(DashboardLoadingContext);
  if (!ctx?.active) return null;

  return (
    <div className="absolute inset-0 z-20 bg-surface/40 backdrop-blur-[3px] transition-opacity">
      <div className="sticky top-[73px] sm:top-[88px] flex h-[calc(100vh-73px)] sm:h-[calc(100vh-88px)] items-center justify-center px-4">
        <LoadingIndicator message={ctx.active.message} detail={ctx.active.detail} />
      </div>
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
  const ctx = useContext(DashboardLoadingContext);

  useEffect(() => {
    if (!ctx) return;
    if (visible) {
      ctx.setEntry(id, { message, detail });
    } else {
      ctx.setEntry(id, null);
    }
    return () => {
      ctx.setEntry(id, null);
    };
  }, [ctx, id, visible, message, detail]);

  return null;
}
