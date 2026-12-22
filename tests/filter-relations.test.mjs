import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const src = readFileSync(new URL("../lib/dashboard/filter-relations.ts", import.meta.url), "utf8");
const out = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { getBidirectionalOptions, resolveMasterFilterChange } = await import(
  `data:text/javascript;base64,${Buffer.from(out.outputText).toString("base64")}`,
);

const options = {
  jenjang: ["Sarjana", "Sarjana Terapan", "Magister"],
  jalur: ["SNBP", "SNBT", "Reguler", "Fast Track S1 ke S2"],
  fakultas: ["12 - Ekonomi dan Bisnis", "13 - Kedokteran", "28 - Sekolah Vokasi"],
  prodi: [
    "Akuntansi (Sarjana)",
    "Manajemen (Magister)",
    "Kedokteran (Sarjana)",
    "Bisnis Logistik (Sarjana Terapan)",
  ],
  jalurByJenjang: {
    Sarjana: ["SNBP", "SNBT"],
    "Sarjana Terapan": ["SNBP", "SNBT"],
    Magister: ["Reguler", "Fast Track S1 ke S2"],
  },
  prodiRelations: [
    { prodi: "Akuntansi (Sarjana)", jenjang: "Sarjana", fakultas: "12 - Ekonomi dan Bisnis" },
    { prodi: "Manajemen (Magister)", jenjang: "Magister", fakultas: "12 - Ekonomi dan Bisnis" },
    { prodi: "Kedokteran (Sarjana)", jenjang: "Sarjana", fakultas: "13 - Kedokteran" },
    { prodi: "Bisnis Logistik (Sarjana Terapan)", jenjang: "Sarjana Terapan", fakultas: "28 - Sekolah Vokasi" },
  ],
};

test("memilih Prodi langsung auto-fill Jenjang dan Fakultas", () => {
  const next = resolveMasterFilterChange(
    { jenjang: "", jalur: "", fakultas: "", prodi: "" },
    "prodi",
    "Akuntansi (Sarjana)",
    options,
    false,
  );
  assert.deepEqual(next, {
    jenjang: "Sarjana",
    jalur: "",
    fakultas: "12 - Ekonomi dan Bisnis",
    prodi: "Akuntansi (Sarjana)",
  });
});

test("memilih Fakultas dengan 1 Jenjang otomatis mengisi Jenjang dan Prodi tunggalnya", () => {
  const next = resolveMasterFilterChange(
    { jenjang: "", jalur: "", fakultas: "", prodi: "" },
    "fakultas",
    "28 - Sekolah Vokasi",
    options,
    false,
  );
  assert.deepEqual(next, {
    jenjang: "Sarjana Terapan",
    jalur: "",
    fakultas: "28 - Sekolah Vokasi",
    prodi: "Bisnis Logistik (Sarjana Terapan)",
  });
});

test("memilih Jalur khusus Magister langsung auto-fill Jenjang, Fakultas, dan Prodi tunggal", () => {
  const next = resolveMasterFilterChange(
    { jenjang: "", jalur: "", fakultas: "", prodi: "" },
    "jalur",
    "Fast Track S1 ke S2",
    options,
    false,
  );
  assert.deepEqual(next, {
    jenjang: "Magister",
    jalur: "Fast Track S1 ke S2",
    fakultas: "12 - Ekonomi dan Bisnis",
    prodi: "Manajemen (Magister)",
  });
});

test("mitigasi: pindah ke Fakultas dari 'Opsi lain' otomatis mereset Prodi yang bentrok", () => {
  const current = {
    jenjang: "Sarjana",
    jalur: "SNBP",
    fakultas: "12 - Ekonomi dan Bisnis",
    prodi: "Akuntansi (Sarjana)",
  };
  const next = resolveMasterFilterChange(current, "fakultas", "13 - Kedokteran", options, false);
  assert.deepEqual(next, {
    jenjang: "Sarjana",
    jalur: "SNBP",
    fakultas: "13 - Kedokteran",
    prodi: "Kedokteran (Sarjana)",
  });
});

test("opsi exclude-self memisahkan opsi cocok dan opsi lain", () => {
  const state = {
    jenjang: "Sarjana",
    jalur: "",
    fakultas: "12 - Ekonomi dan Bisnis",
    prodi: "Akuntansi (Sarjana)",
  };
  const partitioned = getBidirectionalOptions(state, options);
  assert.deepEqual(partitioned.fakultas.matching, ["12 - Ekonomi dan Bisnis"]);
  assert.deepEqual(partitioned.fakultas.other, ["13 - Kedokteran", "28 - Sekolah Vokasi"]);
  assert.deepEqual(partitioned.jalur.matching, ["SNBP", "SNBT"]);
  assert.deepEqual(partitioned.jalur.other, ["Reguler", "Fast Track S1 ke S2"]);
});

test("mengosongkan filter ke Semua tidak mengisi ulang otomatis", () => {
  const current = {
    jenjang: "Sarjana",
    jalur: "",
    fakultas: "12 - Ekonomi dan Bisnis",
    prodi: "Akuntansi (Sarjana)",
  };
  const next = resolveMasterFilterChange(current, "jenjang", "", options, false);
  assert.equal(next.jenjang, "");
  assert.equal(next.prodi, "Akuntansi (Sarjana)");
});

test("facultyLocked tetap mengosongkan fakultas di query URL", () => {
  const next = resolveMasterFilterChange(
    { jenjang: "", jalur: "", fakultas: "12 - Ekonomi dan Bisnis", prodi: "" },
    "prodi",
    "Akuntansi (Sarjana)",
    options,
    true,
  );
  assert.equal(next.fakultas, "");
  assert.equal(next.jenjang, "Sarjana");
});
