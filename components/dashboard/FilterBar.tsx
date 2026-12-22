"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import { LoadingPopup } from "@/components/dashboard/LoadingPopup";
import {
  getBidirectionalOptions,
  resolveMasterFilterChange,
  type PartitionedOptions,
} from "@/lib/dashboard/filter-relations";
import { SEMUA, toQuery } from "@/lib/dashboard/format";
import type { FilterOptions, Filters } from "@/lib/dashboard/types";

const selectCls =
  "w-full rounded-lg border border-border bg-surface-alt px-2.5 py-2 text-xs sm:text-sm text-ink focus:outline-none focus:ring-1 focus:ring-primary";

export function FilterBar({ filters, options, facultyLocked }: { filters: Filters; options: FilterOptions; facultyLocked: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Opsi dropdown dua arah (exclude-self) + mitigasi opsi lain agar tidak terjebak
  const bidirectional = getBidirectionalOptions(
    {
      jenjang: filters.jenjang,
      jalur: filters.jalur,
      fakultas: filters.fakultas,
      prodi: filters.prodi,
    },
    options,
  );

  const change = (key: keyof Filters, value: string) => {
    const next: Filters = { ...filters };
    if (key === "tahun") {
      next.tahun = value ? Number(value) : null;
    } else if (key === "jenjang" || key === "jalur" || key === "fakultas" || key === "prodi") {
      const resolved = resolveMasterFilterChange(
        {
          jenjang: filters.jenjang,
          jalur: filters.jalur,
          fakultas: filters.fakultas,
          prodi: filters.prodi,
        },
        key,
        value,
        options,
        facultyLocked,
      );
      next.jenjang = resolved.jenjang;
      next.jalur = resolved.jalur ?? "";
      next.fakultas = resolved.fakultas;
      next.prodi = resolved.prodi;
    } else {
      next[key] = value as never;
    }

    if (facultyLocked) next.fakultas = "";
    startTransition(() => {
      router.replace(pathname + toQuery(next), { scroll: false });
    });
  };

  const resetAll = () => {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  const hasActiveFilters = Boolean(
    filters.jenjang ||
      filters.jalur ||
      (!facultyLocked && filters.fakultas) ||
      filters.prodi ||
      filters.tahun,
  );

  const fields: ReadonlyArray<{
    key: "jenjang" | "jalur" | "fakultas" | "prodi" | "tahun";
    label: string;
    partitioned: PartitionedOptions;
    colSpan: string;
  }> = [
    { key: "jenjang", label: "JENJANG", partitioned: bidirectional.jenjang, colSpan: "col-span-1" },
    { key: "jalur", label: "JALUR MASUK", partitioned: bidirectional.jalur, colSpan: "col-span-1" },
    { key: "fakultas", label: "FAKULTAS", partitioned: bidirectional.fakultas, colSpan: "col-span-1" },
    { key: "prodi", label: "PRODI (JENJANG)", partitioned: bidirectional.prodi, colSpan: "col-span-2 md:col-span-1" },
    { key: "tahun", label: "TAHUN MASUK", partitioned: { matching: options.tahun.map(String), other: [] }, colSpan: "col-span-1" },
  ];

  return (
    <div className="rounded-card bg-surface p-3.5 sm:p-4 shadow-card min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3">
        {fields.map((f) => {
          const locked = f.key === "fakultas" && facultyLocked;
          return (
            <label key={f.key} className={`block min-w-0 ${f.colSpan}`}>
              <span className="mb-1 block text-[11px] font-bold text-ink-muted truncate" title={f.label}>
                {f.label}
              </span>
              <select
                disabled={locked}
                value={f.key === "tahun" ? (filters.tahun ?? "") : (filters[f.key] || "")}
                onChange={(e) => change(f.key, e.target.value)}
                className={selectCls}
              >
                {!locked && <option value="" className="text-ink">{SEMUA}</option>}
                {(locked ? [filters.fakultas] : f.partitioned.matching).map((o) => (
                  <option key={o} value={o} className="text-ink">
                    {o}
                  </option>
                ))}
                {!locked && f.partitioned.other.length > 0 && (
                  <optgroup label="Pilihan lainnya (menyesuaikan filter)" className="text-ink-muted">
                    {f.partitioned.other.map((o) => (
                      <option key={o} value={o} className="text-gray-400">
                        {o}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
          );
        })}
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
