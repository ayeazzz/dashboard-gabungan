import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { hashPassword } from "../lib/access/password.mjs";
import { migrateAccess } from "./setup-access.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const host = "127.0.0.1";
const db = new PGlite();
const socket = new PGLiteSocketServer({ db, host, port: 0, maxConnections: 16 });
let app;
const stop = () => app?.kill();
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

try {
  await db.exec(await read("db/schema.postgres.sql"));
  for (const file of ["02_seed_master.sql", "03_seed_pendaftaran.sql"]) {
    const seed = await read(`dashboard smup sql/${file}`);
    await db.exec(seed.replace(/^(?:USE|SET)\s[^\n]*;$/gm, ""));
  }
  for (const file of [
    "migrations/smup_add_jalur_kerja_sama.sql",
    "migrations/smup_add_jalur_fast_track.sql",
    "seed_smup_jalur_demo.sql",
  ]) {
    await db.exec(await read(`db/${file}`));
  }
  for (const [domain, table] of [["herregistrasi", "mahasiswa_aktif"], ["nilai", "nilai_mahasiswa"]]) {
    const schema = await read(`db/schema_${domain}.sql`);
    await db.exec(schema.slice(schema.indexOf(`CREATE TABLE ${table} (`)));
    await db.exec(await read(`db/seed_${domain}.sql`));
  }
  await migrateAccess({ query: (sql) => db.exec(sql) });
  const password = randomBytes(12).toString("base64url");
  await db.query(
    `INSERT INTO dashboard_access.accounts (username, display_name, role, password_hash, must_change_password)
     VALUES ('demo.smup', 'Admin Demo SMUP', 'admin', $1, false)`,
    [await hashPassword(password)],
  );
  await socket.start();
  const url = `postgresql://postgres@${socket.getServerConn()}/postgres`;
  console.log(`Akun demo lokal: demo.smup / ${password}`);
  app = spawn(process.execPath, [fileURLToPath(new URL("node_modules/next/dist/bin/next", root)), "dev",
    "--hostname", host, "--port", "0"], {
    cwd: fileURLToPath(root),
    env: {
      ...process.env,
      DATABASE_URL: url,
      DATABASE_URL_AUTH: url,
      DATABASE_URL_SMUP: url,
      DATABASE_URL_HERREG: url,
      DATABASE_URL_NILAI: url,
      SMUP_LOCAL_DEMO: "1",
    },
    stdio: "inherit",
  });
  const [code] = await once(app, "close");
  process.exitCode = code ?? 0;
} catch (error) {
  console.error(`Demo SMUP gagal dijalankan: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (app?.exitCode === null && app.signalCode === null) app.kill();
  await socket.stop();
  await db.close();
}
