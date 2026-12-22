// Types untuk Dashboard Herregistrasi dan KRS
import type { ProdiRelation } from "./filter-relations";

export type FiltersHerregistrasi = {
  jenjang: string;
  fakultas: string;
  prodi: string;
  tahun: number | null;
  statusHerregistrasi: string; // '' | 'Herregistrasi' | 'Tidak Herregistrasi'
  statusKrs: string;            // '' | 'KRS' | 'Tidak KRS'
};

export type FilterOptionsHerregistrasi = {
  jenjang: string[];
  fakultas: string[];
  prodi: string[];
  tahun: number[];
  fakultasByJenjang?: Record<string, string[]>;
  prodiByJenjang?: Record<string, string[]>;
  prodiByFakultas?: Record<string, string[]>;
  prodiRelations?: ProdiRelation[];
};

export type HerregistrasiKpi = {
  jumlahMahasiswa: number;
  jumlahHerregistrasi: number;
  pctHerregistrasi: number | null;
  jumlahKrs: number;
  pctKrs: number | null;
};

export type StatusHerregistrasiRow = {
  label: string;   // 'Herregistrasi' | 'Tidak Herregistrasi'
  jumlah: number;
};

export type JenisHerregistrasiRow = {
  label: string;   // 'Bayar Mandiri' | 'Beasiswa' | 'Cuti' | 'Rp. 0 Pembebasan' | 'Penangguhan'
  jumlah: number;
};

export type StatusKrsRow = {
  label: string;   // 'KRS' | 'Tidak KRS'
  jumlah: number;
};

export type FakultasDistribusiRow = {
  fakultas: string;
  jumlahMahasiswa: number;
  herregistrasi: number;
  krs: number;
};

export type ProdiSummaryRow = {
  prodi: string;
  jenjang: string;
  pctHerregistrasi: number | null;
  pctKrs: number | null;
};

export type HerregistrasiData = {
  kpi: HerregistrasiKpi;
  statusHerregistrasi: StatusHerregistrasiRow[];
  jenisHerregistrasi: JenisHerregistrasiRow[];
  statusKrs: StatusKrsRow[];
  distribusiFakultas: FakultasDistribusiRow[];
  prodiSummary: ProdiSummaryRow[];
  pctHerregistrasiTotal: number | null;
  pctKrsTotal: number | null;
};
