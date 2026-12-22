export type ProdiRelation = {
  prodi: string;
  jenjang: string;
  fakultas: string;
};

export type MasterFilterState = {
  jenjang: string;
  fakultas: string;
  prodi: string;
  jalur?: string;
};

export type MasterFilterOptions = {
  jenjang: string[];
  fakultas: string[];
  prodi: string[];
  jalur?: string[];
  jalurByJenjang?: Record<string, string[]>;
  prodiRelations?: ProdiRelation[];
};

export type PartitionedOptions = {
  matching: string[];
  other: string[];
};

function partition(all: string[], allowed: Set<string>): PartitionedOptions {
  const matching: string[] = [];
  const other: string[] = [];
  for (const item of all) {
    if (allowed.has(item)) matching.push(item);
    else other.push(item);
  }
  return { matching, other };
}

function getValidJenjangsForJalur(
  jalur: string,
  jalurByJenjang?: Record<string, string[]>,
): Set<string> | null {
  if (!jalur || !jalurByJenjang) return null;
  const valid = new Set<string>();
  for (const [jenjang, jalurs] of Object.entries(jalurByJenjang)) {
    if (jalurs.includes(jalur)) valid.add(jenjang);
  }
  return valid;
}

function isJalurValidForJenjang(
  jenjang: string,
  jalur: string,
  jalurByJenjang?: Record<string, string[]>,
): boolean {
  if (!jalur || !jenjang || !jalurByJenjang) return true;
  return jalurByJenjang[jenjang]?.includes(jalur) ?? false;
}

function filterRelations(
  relations: ProdiRelation[],
  state: MasterFilterState,
  jalurByJenjang: Record<string, string[]> | undefined,
  exclude?: keyof MasterFilterState,
): ProdiRelation[] {
  const validJenjangsForJalur =
    exclude !== "jalur" && state.jalur
      ? getValidJenjangsForJalur(state.jalur, jalurByJenjang)
      : null;

  return relations.filter((r) => {
    if (exclude !== "jenjang" && state.jenjang && r.jenjang !== state.jenjang) return false;
    if (exclude !== "fakultas" && state.fakultas && r.fakultas !== state.fakultas) return false;
    if (exclude !== "prodi" && state.prodi && r.prodi !== state.prodi) return false;
    if (validJenjangsForJalur && !validJenjangsForJalur.has(r.jenjang)) return false;
    return true;
  });
}

export function getBidirectionalOptions(
  state: MasterFilterState,
  options: MasterFilterOptions,
): {
  jenjang: PartitionedOptions;
  fakultas: PartitionedOptions;
  prodi: PartitionedOptions;
  jalur: PartitionedOptions;
} {
  const relations = options.prodiRelations ?? [];
  const allJenjang = options.jenjang ?? [];
  const allFakultas = options.fakultas ?? [];
  const allProdi = options.prodi ?? [];
  const allJalur = options.jalur ?? [];

  if (relations.length === 0) {
    return {
      jenjang: { matching: allJenjang, other: [] },
      fakultas: { matching: allFakultas, other: [] },
      prodi: { matching: allProdi, other: [] },
      jalur: { matching: allJalur, other: [] },
    };
  }

  const jenjangAllowed = new Set(
    filterRelations(relations, state, options.jalurByJenjang, "jenjang").map((r) => r.jenjang),
  );
  const fakultasAllowed = new Set(
    filterRelations(relations, state, options.jalurByJenjang, "fakultas").map((r) => r.fakultas),
  );
  const prodiAllowed = new Set(
    filterRelations(relations, state, options.jalurByJenjang, "prodi").map((r) => r.prodi),
  );

  let jalurPartition: PartitionedOptions = { matching: allJalur, other: [] };
  if (allJalur.length > 0 && options.jalurByJenjang) {
    const allowedJenjangs = new Set(
      filterRelations(relations, state, options.jalurByJenjang, "jalur").map((r) => r.jenjang),
    );
    const jalurAllowed = new Set<string>();
    for (const j of allowedJenjangs) {
      for (const m of options.jalurByJenjang[j] ?? []) {
        jalurAllowed.add(m);
      }
    }
    jalurPartition = partition(allJalur, jalurAllowed);
  }

  return {
    jenjang: partition(allJenjang, jenjangAllowed),
    fakultas: partition(allFakultas, fakultasAllowed),
    prodi: partition(allProdi, prodiAllowed),
    jalur: jalurPartition,
  };
}

export function resolveMasterFilterChange(
  current: MasterFilterState,
  key: keyof MasterFilterState,
  value: string,
  options: MasterFilterOptions,
  facultyLocked: boolean,
): MasterFilterState {
  const next: MasterFilterState = { ...current, [key]: value };
  const relations = options.prodiRelations ?? [];

  // Jika user sengaja mengosongkan filter ke "Semua", jangan isi ulang otomatis.
  if (!value || relations.length === 0) {
    if (facultyLocked) next.fakultas = "";
    return next;
  }

  // 1. Selesaikan konflik dengan filter lain yang sedang aktif (mitigasi agar tidak terjebak).
  if (key === "prodi") {
    const rel = relations.find((r) => r.prodi === value);
    if (rel) {
      if (next.jenjang && next.jenjang !== rel.jenjang) next.jenjang = "";
      if (!facultyLocked && next.fakultas && next.fakultas !== rel.fakultas) next.fakultas = "";
      if (next.jalur && !isJalurValidForJenjang(rel.jenjang, next.jalur, options.jalurByJenjang)) {
        next.jalur = "";
      }
    }
  } else if (key === "fakultas") {
    const fakRels = relations.filter((r) => r.fakultas === value);
    const validJenjangs = new Set(fakRels.map((r) => r.jenjang));
    if (next.prodi && !fakRels.some((r) => r.prodi === next.prodi)) next.prodi = "";
    if (next.jenjang && !validJenjangs.has(next.jenjang)) next.jenjang = "";
    if (next.jalur) {
      const targetJenjangs = next.jenjang ? [next.jenjang] : [...validJenjangs];
      const jalurStillValid = targetJenjangs.some((j) =>
        isJalurValidForJenjang(j, next.jalur!, options.jalurByJenjang),
      );
      if (!jalurStillValid) next.jalur = "";
    }
  } else if (key === "jenjang") {
    const jenjangRels = relations.filter((r) => r.jenjang === value);
    if (next.prodi && !jenjangRels.some((r) => r.prodi === next.prodi)) next.prodi = "";
    if (!facultyLocked && next.fakultas && !jenjangRels.some((r) => r.fakultas === next.fakultas)) {
      next.fakultas = "";
    }
    if (next.jalur && !isJalurValidForJenjang(value, next.jalur, options.jalurByJenjang)) {
      next.jalur = "";
    }
  } else if (key === "jalur") {
    const validJenjangs = getValidJenjangsForJalur(value, options.jalurByJenjang);
    if (validJenjangs) {
      if (next.jenjang && !validJenjangs.has(next.jenjang)) next.jenjang = "";
      const jalurRels = relations.filter((r) => validJenjangs.has(r.jenjang));
      if (next.prodi && !jalurRels.some((r) => r.prodi === next.prodi)) next.prodi = "";
      if (!facultyLocked && next.fakultas && !jalurRels.some((r) => r.fakultas === next.fakultas)) {
        next.fakultas = "";
      }
    }
  }

  // 2. Auto-fill dimensi lain yang opsinya mengerucut tepat ke 1 nilai unik.
  const matched = filterRelations(relations, next, options.jalurByJenjang);
  if (matched.length > 0) {
    const uniqueJenjang = new Set(matched.map((r) => r.jenjang));
    const uniqueFakultas = new Set(matched.map((r) => r.fakultas));
    const uniqueProdi = new Set(matched.map((r) => r.prodi));

    if (!next.jenjang && uniqueJenjang.size === 1) {
      next.jenjang = [...uniqueJenjang][0];
    }
    if (!facultyLocked && !next.fakultas && uniqueFakultas.size === 1) {
      next.fakultas = [...uniqueFakultas][0];
    }
    if (!next.prodi && uniqueProdi.size === 1) {
      next.prodi = [...uniqueProdi][0];
    }
  }

  if (facultyLocked) next.fakultas = "";
  return next;
}
