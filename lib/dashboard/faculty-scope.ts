import "server-only";
import type { Pool, QueryResultRow } from "pg";

export type FacultyScope = { id: number; label: string } | null;

export async function resolveFacultyScope(pool: Pool, code: string | null): Promise<FacultyScope> {
  if (code === null) return null;
  const { rows } = await pool.query<NonNullable<FacultyScope>>(
    "SELECT id, nama_lengkap AS label FROM public.fakultas WHERE nama_lengkap LIKE $1",
    [`${code} - %`],
  );
  if (rows.length !== 1) throw new Error("Pemetaan fakultas dashboard tidak valid.");
  return rows[0];
}

type FactTable = "pendaftaran" | "mahasiswa_aktif" | "nilai_mahasiswa";

export function dashboardQuery(pool: Pool, fact: FactTable, scope: FacultyScope) {
  return <Row extends QueryResultRow = QueryResultRow>(statement: string, params: unknown[] = []) => {
    if (!scope) return pool.query<Row>(statement, params);

    const faculty = `$${params.length + 1}`;
    // All aggregates and option queries resolve these names to the restricted relations.
    const relations = `
      fakultas AS (SELECT * FROM public.fakultas WHERE id = ${faculty}),
      program_studi AS (SELECT * FROM public.program_studi WHERE fakultas_id = ${faculty}),
      ${fact} AS (
        SELECT d.* FROM public.${fact} d
        WHERE d.fakultas_id = ${faculty}
          AND (d.prodi_id IS NULL OR EXISTS (SELECT 1 FROM program_studi ps WHERE ps.id = d.prodi_id))
      )${fact === "pendaftaran" ? `,
      daya_tampung AS (
        SELECT d.* FROM public.daya_tampung d JOIN program_studi ps ON ps.id = d.prodi_id
      ),
      daya_tampung_jalur AS (
        SELECT d.* FROM public.daya_tampung_jalur d JOIN program_studi ps ON ps.id = d.prodi_id
      )` : ""}
    `;
    const sql = statement.trimStart();
    const scopedSql = /^WITH\s/i.test(sql)
      ? `WITH ${relations}, ${sql.replace(/^WITH\s+/i, "")}`
      : `WITH ${relations} ${sql}`;
    return pool.query<Row>(scopedSql, [...params, scope.id]);
  };
}
