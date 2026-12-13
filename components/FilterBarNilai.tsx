"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingPopup } from "@/components/dashboard/LoadingPopup";
import { SEMUA } from "@/lib/dashboard/format";
import type { FiltersNilai, FilterOptionsNilai } from "@/lib/dashboard/types-nilai";

const selectCls =
  "w-full rounded-lg border border-border bg-surface-alt px-2.5 py-2 text-xs sm:text-sm text-ink focus:outline-none focus:ring-1 focus:ring-primary";

function toQueryNilai(f: FiltersNilai): string {
  const q = new URLSearchParams();
  if (f.jenjang) q.set("jenjang", f.jenjang);
  if (f.fakultas) q.set("fakultas", f.fakultas);
  if (f.prodi) q.set("prodi", f.prodi);
  if (f.tahun) q.set("tahun", String(f.tahun));
  if (f.kategoriNilai) q.set("kategoriNilai", f.kategoriNilai);
  if (f.jenisNilai) q.set("jenisNilai", f.jenisNilai);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export default function FilterBarNilai({
  filters,
  options,
  facultyLocked,
}: {
  filters: FiltersNilai;
  options: FilterOptionsNilai;
  facultyLocked: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Opsi dropdown dinamis berdasarkan pilihan Jenjang dan Fakultas
  const fakultasOptions = filters.jenjang
    ? (options.fakultasByJenjang?.[filters.jenjang] ?? options.fakultas)
    : options.fakultas;

  let prodiOptions = options.prodi ?? [];
  if (filters.jenjang && options.prodiByJenjang?.[filters.jenjang]) {
    prodiOptions = options.prodiByJenjang[filters.jenjang];
  }
  if (filters.fakultas && options.prodiByFakultas?.[filters.fakultas]) {
    const fakSet = new Set(options.prodiByFakultas[filters.fakultas]);
    prodiOptions = prodiOptions.filter((p) => fakSet.has(p));
  }

  const change = (key: keyof FiltersNilai, value: string) => {
    const next: FiltersNilai = { ...filters };
    if (key === "tahun") {
      next.tahun = value ? Number(value) : null;
    } else {
      next[key] = value;
    }

    if (key === "jenjang") {
      if (value) {
        const validFaks = options.fakultasByJenjang?.[value];
        if (!facultyLocked && validFaks && next.fakultas && !validFaks.includes(next.fakultas)) {
          next.fakultas = "";
        }
        const validProdis = options.prodiByJenjang?.[value];
        if (validProdis && next.prodi && !validProdis.includes(next.prodi)) {
          next.prodi = "";
        }
      }
    } else if (key === "fakultas") {
      if (value) {
        const validProdis = options.prodiByFakultas?.[value];
        if (validProdis && next.prodi && !validProdis.includes(next.prodi)) {
          next.prodi = "";
        }
      }
    }

    if (facultyLocked) next.fakultas = "";
    startTransition(() => {
      router.replace(pathname + toQueryNilai(next), { scroll: false });
    });
  };

  const resetAll = () => {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  const hasActiveFilters = Boolean(
    filters.jenjang ||
      (!facultyLocked && filters.fakultas) ||
      filters.prodi ||
      filters.tahun ||
      filters.kategoriNilai ||
      filters.jenisNilai,
  );

  const KATEGORI_NILAI = ["Reguler", "Perbaikan", "Alih Kredit"];
  const JENIS_NILAI = ["A", "A-", "B+", "B", "B-", "C+", "C", "D", "E", "K", "Null"];

  return (
    <div className="rounded-card bg-surface p-3.5 sm:p-4 shadow-card min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        {/* Jenjang */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">JENJANG</span>
          <select
            value={filters.jenjang}
            onChange={(e) => change("jenjang", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {(options.jenjang ?? []).map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        {/* Fakultas */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">FAKULTAS</span>
          <select
            value={filters.fakultas}
            disabled={facultyLocked}
            onChange={(e) => change("fakultas", e.target.value)}
            className={selectCls}
          >
            {!facultyLocked && <option value="">{SEMUA}</option>}
            {(facultyLocked ? [filters.fakultas] : fakultasOptions).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        {/* Program Studi */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">PROGRAM STUDI</span>
          <select
            value={filters.prodi}
            onChange={(e) => change("prodi", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {prodiOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        {/* Tahun Masuk */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">TAHUN MASUK</span>
          <select
            value={filters.tahun ?? ""}
            onChange={(e) => change("tahun", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {(options.tahun ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        {/* Kategori Nilai */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">KATEGORI NILAI</span>
          <select
            value={filters.kategoriNilai}
            onChange={(e) => change("kategoriNilai", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {KATEGORI_NILAI.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        {/* Jenis Nilai */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">JENIS NILAI</span>
          <select
            value={filters.jenisNilai}
            onChange={(e) => change("jenisNilai", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {JENIS_NILAI.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-ink-muted">
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              disabled={isPending}
              className="rounded-md border border-primary/40 bg-primary-subtle px-2 py-1 text-[11px] font-semibold text-ink hover:bg-primary transition-colors disabled:opacity-60"
            >
              ↺ Reset Semua Filter
            </button>
          )}
        </div>
        {isPending && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
            <span
              aria-hidden="true"
              className="size-3 animate-spin rounded-full border-2 border-primary-light border-t-primary-accent"
            />
            Memuat data…
          </span>
        )}
      </div>
      <LoadingPopup visible={isPending} message="Memuat data filter…" />
    </div>
  );
}
