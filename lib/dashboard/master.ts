// Aturan master: jalur masuk yang sah untuk tiap jenjang.
// Dipakai bersama oleh opsi dropdown, query SQL, dan data mock supaya tidak ada
// kombinasi tidak valid (mis. SNBP untuk Magister) yang ikut terhitung.
const JALUR_KERJA_SAMA_BY_JENJANG = {
  Sarjana: ["S1 Kerja Sama", "S1 Nilai UTBK (Kerja Sama)", "S1 Ujian SMUP (Kerja Sama)"],
  "Sarjana Terapan": ["D4 Kerja Sama", "D4 Nilai UTBK (Kerja Sama)", "D4 Ujian SMUP (Kerja Sama)"],
  Magister: ["S2 Kerja Sama"],
  Doktor: ["S3 Kerja Sama"],
  Spesialis: ["Spesialis Kerjasama"],
};

const JALUR_FAST_TRACK_BY_JENJANG = {
  Magister: "Fast Track S1 ke S2",
  Doktor: "Fast Track S2 ke S3",
};

export const JALUR_DENGAN_KUOTA_KHUSUS = [
  ...Object.values(JALUR_KERJA_SAMA_BY_JENJANG).flat(),
  ...Object.values(JALUR_FAST_TRACK_BY_JENJANG),
];

export const JALUR_BY_JENJANG: Record<string, string[]> = {
  Sarjana: ["Mandiri", "SNBP", "SNBT", ...JALUR_KERJA_SAMA_BY_JENJANG.Sarjana],
  "Sarjana Terapan": ["Mandiri", "SNBP", "SNBT", ...JALUR_KERJA_SAMA_BY_JENJANG["Sarjana Terapan"]],
  Magister: [
    "Berbasis Project", "Double Degree", "RPL", "Reguler",
    ...JALUR_KERJA_SAMA_BY_JENJANG.Magister,
    JALUR_FAST_TRACK_BY_JENJANG.Magister,
  ],
  Doktor: [
    "Berbasis Project", "Reguler",
    ...JALUR_KERJA_SAMA_BY_JENJANG.Doktor,
    JALUR_FAST_TRACK_BY_JENJANG.Doktor,
  ],
  Spesialis: ["Berbasis Project", "Reguler", ...JALUR_KERJA_SAMA_BY_JENJANG.Spesialis],
  Subspesialis: ["Berbasis Project", "Reguler"],
  Profesi: ["Berbasis Project", "Internal", "Reguler"],
};

export const isJalurValid = (jenjang: string, jalur: string): boolean =>
  JALUR_BY_JENJANG[jenjang]?.includes(jalur) ?? false;

// Potongan SQL `(VALUES (...), (...))` untuk pasangan (jenjang, jalur) yang sah.
export const VALID_PAIRS_SQL = `(VALUES ${Object.entries(JALUR_BY_JENJANG)
  .flatMap(([j, list]) => list.map((m) => `('${j}','${m}')`))
  .join(", ")})`;
