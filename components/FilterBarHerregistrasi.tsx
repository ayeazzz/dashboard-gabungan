"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingPopup } from "@/components/dashboard/LoadingPopup";
import {
  getBidirectionalOptions,
  resolveMasterFilterChange,
} from "@/lib/dashboard/filter-relations";
import { SEMUA } from "@/lib/dashboard/format";
import type { FiltersHerregistrasi, FilterOptionsHerregistrasi } from "@/lib/dashboard/types-herregistrasi";

const selectCls =
  "w-full rounded-lg border border-border bg-surface-alt px-2.5 py-2 text-xs sm:text-sm text-ink focus:outline-none focus:ring-1 focus:ring-primary";

function toQueryHerregistrasi(f: FiltersHerregistrasi): string {
  const q = new URLSearchParams();
  if (f.jenjang) q.set("jenjang", f.jenjang);
  if (f.fakultas) q.set("fakultas", f.fakultas);
  if (f.prodi) q.set("prodi", f.prodi);
  if (f.tahun) q.set("tahun", String(f.tahun));
  if (f.statusHerregistrasi) q.set("statusHerregistrasi", f.statusHerregistrasi);
  if (f.statusKrs) q.set("statusKrs", f.statusKrs);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export default function FilterBarHerregistrasi({
  filters,
  options,
  facultyLocked,
}: {
  filters: FiltersHerregistrasi;
  options: FilterOptionsHerregistrasi;
  facultyLocked: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Opsi dropdown dua arah (exclude-self) + mitigasi opsi lain agar tidak terjebak
  const bidirectional = getBidirectionalOptions(
    {
      jenjang: filters.jenjang,
      fakultas: filters.fakultas,
      prodi: filters.prodi,
    },
    options,
  );

  const change = (key: keyof FiltersHerregistrasi, value: string) => {
    const next: FiltersHerregistrasi = { ...filters };
    if (key === "tahun") {
      next.tahun = value ? Number(value) : null;
    } else if (key === "jenjang" || key === "fakultas" || key === "prodi") {
      const resolved = resolveMasterFilterChange(
        {
          jenjang: filters.jenjang,
          fakultas: filters.fakultas,
          prodi: filters.prodi,
        },
        key,
        value,
        options,
        facultyLocked,
      );
      next.jenjang = resolved.jenjang;
      next.fakultas = resolved.fakultas;
      next.prodi = resolved.prodi;
    } else {
      next[key] = value;
    }

    if (facultyLocked) next.fakultas = "";
    startTransition(() => {
      router.replace(pathname + toQueryHerregistrasi(next), { scroll: false });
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
      filters.statusHerregistrasi ||
      filters.statusKrs,
  );

  const STATUS_HERREGISTRASI = ["Herregistrasi", "Tidak Herregistrasi"];
  const STATUS_KRS = ["KRS", "Tidak KRS"];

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
            <option value="" className="text-ink">{SEMUA}</option>
            {bidirectional.jenjang.matching.map((o) => (
              <option key={o} value={o} className="text-ink">{o}</option>
            ))}
            {bidirectional.jenjang.other.length > 0 && (
              <optgroup label="Pilihan lainnya (menyesuaikan filter)" className="text-ink-muted">
                {bidirectional.jenjang.other.map((o) => (
                  <option key={o} value={o} className="text-gray-400">{o}</option>
                ))}
              </optgroup>
            )}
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
            {!facultyLocked && <option value="" className="text-ink">{SEMUA}</option>}
            {(facultyLocked ? [filters.fakultas] : bidirectional.fakultas.matching).map((o) => (
              <option key={o} value={o} className="text-ink">{o}</option>
            ))}
            {!facultyLocked && bidirectional.fakultas.other.length > 0 && (
              <optgroup label="Pilihan lainnya (menyesuaikan filter)" className="text-ink-muted">
                {bidirectional.fakultas.other.map((o) => (
                  <option key={o} value={o} className="text-gray-400">{o}</option>
                ))}
              </optgroup>
            )}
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
            <option value="" className="text-ink">{SEMUA}</option>
            {bidirectional.prodi.matching.map((o) => (
              <option key={o} value={o} className="text-ink">{o}</option>
            ))}
            {bidirectional.prodi.other.length > 0 && (
              <optgroup label="Pilihan lainnya (menyesuaikan filter)" className="text-ink-muted">
                {bidirectional.prodi.other.map((o) => (
                  <option key={o} value={o} className="text-gray-400">{o}</option>
                ))}
              </optgroup>
            )}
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
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        {/* Status Herregistrasi */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">STATUS HERREGISTRASI</span>
          <select
            value={filters.statusHerregistrasi}
            onChange={(e) => change("statusHerregistrasi", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {STATUS_HERREGISTRASI.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        {/* Status KRS */}
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate">STATUS KRS</span>
          <select
            value={filters.statusKrs}
            onChange={(e) => change("statusKrs", e.target.value)}
            className={selectCls}
          >
            <option value="">{SEMUA}</option>
            {STATUS_KRS.map((o) => (
              <option key={o} value={o}>{o}</option>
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
