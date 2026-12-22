import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { chromium } from "playwright";
import { migrateAccess, readSharedFaculties, seedAccess } from "../../scripts/setup-access.mjs";

const root = new URL("../../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const nextCli = fileURLToPath(new URL("node_modules/next/dist/bin/next", root));
const host = "127.0.0.1";

export const newPassword = () => randomBytes(18).toString("base64url");

export async function startLocalAccessTest(t) {
  const db = new PGlite();
  const socket = new PGLiteSocketServer({ db, host, port: 0, maxConnections: 16 });
  let app;
  let appClosed;
  let browser;
  t.after(async () => {
    await browser?.close();
    if (app) {
      app.kill();
      await appClosed;
    }
    await socket.stop();
    await db.close();
  });

  await db.exec(await read("db/schema.postgres.sql"));
  // Load the two domain tables into the same fresh database as the shared master tables.
  for (const [path, table] of [["db/schema_herregistrasi.sql", "mahasiswa_aktif"], ["db/schema_nilai.sql", "nilai_mahasiswa"]]) {
    const schema = await read(path);
    const start = schema.indexOf(`CREATE TABLE ${table} (`);
    assert.notEqual(start, -1, `Missing schema for ${table}`);
    await db.exec(schema.slice(start));
  }
  await db.exec(await read("tests/e2e/access-fixture.sql"));

  const client = {
    query: async (sql, params) => params ? db.query(sql, params) : (await db.exec(sql))[0],
  };
  await migrateAccess(client);
  await socket.start();
  const databaseUrl = `postgresql://postgres@${socket.getServerConn()}/postgres`;
  const env = {
    ...process.env,
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
    SMUP_LOCAL_DEMO: "0",
    DATABASE_URL: databaseUrl,
    DATABASE_URL_AUTH: databaseUrl,
    DATABASE_URL_SMUP: databaseUrl,
    DATABASE_URL_HERREG: databaseUrl,
    DATABASE_URL_NILAI: databaseUrl,
  };
  const passwords = Object.fromEntries(
    ["superadmin", "admin", "admin.keperawatan", "admin.feb"].map((username) => [username, newPassword()]),
  );
  const faculties = await readSharedFaculties(env);
  assert.equal(await seedAccess(client, faculties, {
    AUTH_SEED_SUPERADMIN_PASSWORD: passwords.superadmin,
    AUTH_SEED_ADMIN_PASSWORD: passwords.admin,
    AUTH_SEED_KEPERAWATAN_PASSWORD: passwords["admin.keperawatan"],
    AUTH_SEED_FEB_PASSWORD: passwords["admin.feb"],
  }), 4);
  assert.equal(await seedAccess(client, faculties, {}), 0);

  const cwd = fileURLToPath(root);
  const build = spawn(process.execPath, [nextCli, "build"], { cwd, env, stdio: "inherit" });
  try {
    const [buildCode] = await once(build, "close");
    assert.equal(buildCode, 0, "Next.js build failed");
  } finally {
    if (build.exitCode === null) build.kill();
  }

  app = spawn(process.execPath, [nextCli, "start", "--hostname", host, "--port", "0"], {
    cwd,
    env,
    stdio: ["ignore", "pipe", "ignore"],
  });
  let startup = "";
  app.stdout.on("data", (chunk) => { startup += chunk; });
  appClosed = new Promise((resolve) => app.once("close", resolve));
  app.on("error", (error) => { startup += error.message; });
  const originPattern = /http:\/\/127\.0\.0\.1:[1-9][0-9]*/;
  let origin;
  for (let attempt = 0; attempt < 120 && app.exitCode === null; attempt++) {
    origin = startup.match(originPattern)?.[0];
    if (origin) {
      const response = await fetch(`${origin}/login`, { signal: AbortSignal.timeout(5000) }).catch(() => null);
      if (response?.ok) {
        await response.body?.cancel();
        break;
      }
      origin = undefined;
    }
    await delay(250);
  }
  assert.ok(origin, `Local test server did not respond.\n${startup}`);

  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH });
  return { browser, db, origin, passwords };
}
