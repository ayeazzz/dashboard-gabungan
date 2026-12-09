import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { Client } from "pg";
import { hashPassword } from "../lib/access/password.mjs";

const seedAccounts = [
  ["superadmin", "Super Admin", "super_admin", null, "AUTH_SEED_SUPERADMIN_PASSWORD"],
  ["admin", "Admin", "admin", null, "AUTH_SEED_ADMIN_PASSWORD"],
  ["admin.keperawatan", "Admin Fakultas Keperawatan", "faculty", "22", "AUTH_SEED_KEPERAWATAN_PASSWORD"],
  ["admin.feb", "Admin Fakultas Ekonomi dan Bisnis", "faculty", "12", "AUTH_SEED_FEB_PASSWORD"],
];

async function withClient(config, run) {
  const client = new Client({ connectionTimeoutMillis: 5000, ...config });
  try {
    await client.connect();
    return await run(client);
  } finally {
    await client.end();
  }
}

export async function migrateAccess(client) {
  for (const migration of ["001_dashboard_accounts.sql", "002_login_attempts.sql", "003_account_dashboard_access.sql"]) {
    const sql = await readFile(new URL(`../db/migrations/${migration}`, import.meta.url), "utf8");
    await client.query(sql);
  }
}

export async function readSharedFaculties(env) {
  const domains = [
    ["SMUP/PMB", env.DATABASE_URL_SMUP ?? env.DATABASE_URL],
    ["Herregistrasi", env.DATABASE_URL_HERREG],
    ["Nilai", env.DATABASE_URL_NILAI],
  ];
  const masters = await Promise.all(domains.map(async ([domain, connectionString]) => {
    if (!connectionString) throw new Error(`URL database ${domain} belum disetel.`);
    return withClient({ connectionString }, async (client) => {
      const { rows } = await client.query(`
        SELECT substring(nama_lengkap FROM '^([0-9]{2}) - ') AS code, nama_lengkap AS label
        FROM public.fakultas
        WHERE nama_lengkap ~ '^[0-9]{2} - '
      `);
      const faculties = new Map(rows.map(({ code, label }) => [code, label]));
      if (faculties.size !== rows.length) throw new Error(`Kode fakultas ganda di ${domain}.`);
      return faculties;
    });
  }));

  const [smup, herreg, nilai] = masters;
  return new Map([...smup].filter(([code, label]) => herreg.get(code) === label && nilai.get(code) === label));
}

export async function seedAccess(client, faculties, env) {
  for (const [, , , code] of seedAccounts) {
    if (code && !faculties.has(code)) {
      throw new Error(`Kode fakultas ${code} belum cocok di ketiga database dashboard.`);
    }
  }

  await client.query("BEGIN");
  try {
    const { rows } = await client.query("SELECT username FROM dashboard_access.accounts WHERE username = ANY($1)", [
      seedAccounts.map(([username]) => username),
    ]);
    const existing = new Set(rows.map(({ username }) => username));
    const missing = seedAccounts.filter(([username]) => !existing.has(username));
    for (const [, , , , envKey] of missing) {
      const length = env[envKey]?.length ?? 0;
      if (length < 12 || length > 128) throw new Error(`${envKey} wajib diisi dengan 12 hingga 128 karakter.`);
    }

    for (const [code, label] of faculties) {
      await client.query(
        "INSERT INTO dashboard_access.faculties (code, label) VALUES ($1, $2) ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label",
        [code, label],
      );
    }

    let created = 0;
    for (const [username, displayName, role, facultyCode, envKey] of missing) {
      const hash = await hashPassword(env[envKey]);
      const result = await client.query(`
        INSERT INTO dashboard_access.accounts (username, display_name, role, faculty_code, password_hash)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (username) DO NOTHING
      `, [username, displayName, role, facultyCode, hash]);
      created += result.rowCount;
    }

    await client.query("COMMIT");
    return created;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  for (const path of [".env.local", ".env"]) {
    if (existsSync(path)) process.loadEnvFile(path);
  }
  const action = process.argv[2];
  const connectionString = process.env.DATABASE_URL_AUTH;
  if (!connectionString) throw new Error("DATABASE_URL_AUTH belum disetel.");
  if (action === "migrate") {
    await withClient({ connectionString }, migrateAccess);
    console.log("Migrasi akun dan sesi berhasil.");
  } else if (action === "seed") {
    const faculties = await readSharedFaculties(process.env);
    const created = await withClient({ connectionString }, (client) => seedAccess(client, faculties, process.env));
    console.log(`Seed berhasil. ${created} akun dibuat.`);
  } else {
    throw new Error("Gunakan perintah migrate atau seed.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    const postgresError = typeof error.code === "string";
    console.error(postgresError ? `Setup akun gagal (${error.code}).` : error.message);
    process.exitCode = 1;
  });
}
