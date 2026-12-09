import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { newPassword, startLocalAccessTest } from "./access-local.mjs";

const dashboards = [
  { path: "/", kpi: "Jumlah Pendaftar", table: "pendaftaran", filter: "d.flag_tahun_teks = 0" },
  { path: "/pmb", kpi: "Total Pendaftar", table: "pendaftaran", filter: "d.flag_tahun_teks = 0" },
  { path: "/herregistrasi", kpi: "Jumlah Mahasiswa", table: "mahasiswa_aktif", filter: "true" },
  { path: "/nilai", kpi: "Transaksi Mata Kuliah", table: "nilai_mahasiswa", filter: "true" },
];
const nursing = { id: 5, label: "22 - Keperawatan", program: "Keperawatan (Sarjana)", year: "2024" };
const economics = { id: 2, label: "12 - Ekonomi dan Bisnis", program: "Akuntansi (Sarjana)", year: "2025" };
const loginRoute = "**/login";
const passwordRoute = "**/ganti-kata-sandi";
const directory = "/kelola-akun";
const manageLink = (page) => page.getByRole("link", { name: "Kelola Akun", exact: true });
const profileButton = (page) => page.getByRole("button", { name: "Menu profil", exact: true });
const manageUser = (page, username) => page.getByRole("button", { name: `Kelola ${username}`, exact: true });
const message = (page, text) => page.getByRole("status").getByText(text, { exact: true }).waitFor();
const facultyFilter = (page) => page.locator("label").filter({ has: page.getByText("FAKULTAS", { exact: true }) }).locator("select");
const actionPost = (request) => request.method() === "POST" && request.url().endsWith(directory) && Boolean(request.headers()["next-action"]);

async function enterCredentials(page, username, password) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

async function changePassword(page, password) {
  await page.getByLabel("Kata sandi baru", { exact: true }).fill(password);
  await page.getByLabel("Konfirmasi kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
}

async function logOut(page) {
  await profileButton(page).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await page.waitForURL(loginRoute);
}

async function sessionCookie(page) {
  const cookie = (await page.context().cookies()).find(({ name }) => name === "unpad_dashboard_session");
  assert.ok(cookie, "Missing session cookie");
  return cookie;
}

async function expectKpi(page, label, value) {
  const card = page.getByText(label, { exact: true }).first().locator("..");
  await card.locator("p").nth(1).filter({ hasText: new RegExp(`^${value}$`) }).waitFor();
}

async function countRows(db, { table, filter }, faculty = null, restrictProgram = false) {
  const { rows: [result] } = await db.query(`
    SELECT count(*)::int AS total FROM ${table} d
    WHERE (${filter}) AND ($1::int IS NULL OR d.fakultas_id = $1)
      AND (NOT $2::boolean OR d.prodi_id IS NULL OR EXISTS (
        SELECT 1 FROM program_studi p WHERE p.id = d.prodi_id AND p.fakultas_id = d.fakultas_id
      ))
  `, [faculty?.id ?? null, restrictProgram]);
  return result.total;
}

async function checkDashboards(page, db, faculty) {
  for (const dashboard of dashboards) {
    const filter = facultyFilter(page);
    if (faculty) {
      const other = faculty === nursing ? economics : nursing;
      const params = new URLSearchParams({ fakultas: other.label, prodi: other.program, jenjang: "Sarjana" });
      const response = await page.goto(`${dashboard.path}?${params}`);
      assert.match(response.headers()["cache-control"], /no-store/);
      await expectKpi(page, dashboard.kpi, await countRows(db, dashboard, faculty, true));
      assert.ok(await filter.isDisabled());
      assert.deepEqual(await filter.locator("option").allTextContents(), [faculty.label]);
      const programFilter = page.locator("label").filter({
        has: page.getByText(/^(PRODI \(JENJANG\)|PROGRAM STUDI)$/),
      }).locator("select");
      const options = await programFilter.locator("option").allTextContents();
      assert.ok(options.includes(faculty.program));
      assert.ok(!options.includes(other.program));
      assert.ok(!(await page.locator("tbody").allTextContents()).join().includes(other.program));
    } else {
      await page.goto(dashboard.path);
      await expectKpi(page, dashboard.kpi, await countRows(db, dashboard));
      assert.ok(await filter.isEnabled());
      await filter.selectOption(economics.label);
      await page.waitForURL((url) => url.searchParams.get("fakultas") === economics.label);
      await expectKpi(page, dashboard.kpi, await countRows(db, dashboard, economics));
    }
  }
  if (faculty) {
    const other = faculty === nursing ? economics : nursing;
    await page.goto(`/?tahun=2020&fakultas=${encodeURIComponent(other.label)}`);
    await page.getByText("Tidak ada data untuk filter yang dipilih.", { exact: true }).waitFor();
    await page.getByRole("button", { name: /Reset Semua Filter/ }).click();
    await page.waitForURL((url) => url.pathname === "/" && !url.search);
    await expectKpi(page, dashboards[0].kpi, await countRows(db, dashboards[0], faculty, true));
    const yearHeaders = page.getByRole("columnheader", { name: faculty.year, exact: true });
    await yearHeaders.first().waitFor();
    assert.equal(await yearHeaders.count(), 2);
    assert.equal(await page.getByRole("columnheader", { name: other.year, exact: true }).count(), 0);
  }
}

async function fillNewAccount(page, username, role, code) {
  await page.getByRole("button", { name: "Tambah akun", exact: true }).click();
  const form = page.getByRole("region", { name: "Tambah akun" });
  await form.locator("[name=displayName]").fill(username);
  await form.locator("[name=username]").fill(username);
  await form.locator("[name=role]").selectOption(role);
  if (code) await form.locator("[name=facultyCode]").selectOption(code);
  const request = page.waitForRequest(actionPost);
  await form.getByRole("button", { name: "Buat akun" }).click();
  await message(page, "Akun dibuat.");
  const password = await page.getByRole("status").locator("code").innerText();
  await page.getByRole("button", { name: "Tutup", exact: true }).click();
  assert.equal(await page.getByRole("status").locator("code").count(), 0);
  return { password, request: await request };
}

async function replayAccountAction(page, request) {
  const headers = request.headers();
  const response = await page.request.post(directory, {
    headers: {
      accept: "text/x-component",
      "content-type": headers["content-type"],
      "next-action": headers["next-action"],
      origin: new URL(request.url()).origin,
      ...(headers["next-router-state-tree"] && { "next-router-state-tree": headers["next-router-state-tree"] }),
    },
    data: request.postDataBuffer(),
  });
  assert.match(await response.text(), /Akses ditolak/);
}

test("release checks for dashboard access on local PostgreSQL", { timeout: 240_000 }, async (t) => {
  const { browser, db, origin, passwords } = await startLocalAccessTest(t);
  async function openPage() {
    const page = await browser.newPage({ baseURL: origin });
    page.setDefaultTimeout(15_000);
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    return page;
  }

  const page = await openPage();
  const changedPasswords = {};
  let seedAccountsVerified = false;
  async function signIn(page, username, password, expected = origin + "/") {
    await enterCredentials(page, username, password);
    await page.waitForURL(expected);
  }

  await t.test("all dashboard routes require a session and seed accounts must change their passwords", async () => {
    for (const path of [...dashboards.map((dashboard) => dashboard.path), directory]) {
      const response = await page.goto(path);
      assert.match(response.headers()["cache-control"], /no-store/);
      await page.waitForURL(loginRoute);
    }

    const accounts = [
      ["superadmin", null], ["admin", null], ["admin.keperawatan", nursing], ["admin.feb", economics],
    ];
    for (const [username, faculty] of accounts) {
      await signIn(page, username, passwords[username], passwordRoute);
      const initial = await sessionCookie(page);
      assert.ok(initial.httpOnly && initial.secure && initial.sameSite === "Lax");
      await page.goto("/nilai");
      await page.waitForURL(passwordRoute);
      changedPasswords[username] = newPassword();
      await changePassword(page, changedPasswords[username]);
      await page.waitForURL(origin + "/");
      const rotated = await sessionCookie(page);
      assert.notEqual(initial.value, rotated.value);
      await checkDashboards(page, db, faculty);
      await logOut(page);
      await page.context().addCookies([rotated]);
      await page.goto("/nilai");
      await page.waitForURL(loginRoute);
      await page.context().clearCookies();
    }
    seedAccountsVerified = true;
  });
  if (!seedAccountsVerified) return;

  await t.test("wrong credentials, a rate limit, and an expired session cannot enter dashboards", async () => {
    await enterCredentials(page, "admin", newPassword());
    await page.getByRole("alert").getByText(/Username atau kata sandi salah/).waitFor();
    await db.query("UPDATE dashboard_access.login_attempts SET attempts = 8 WHERE username = 'admin'");
    await enterCredentials(page, "admin", changedPasswords.admin);
    await page.getByRole("alert").getByText(/batas percobaan/).waitFor();
    await db.query("DELETE FROM dashboard_access.login_attempts WHERE username = 'admin'");

    await signIn(page, "admin", changedPasswords.admin);
    const { value } = await sessionCookie(page);
    await db.query(`
      UPDATE dashboard_access.sessions SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour'
      WHERE token_hash = $1
    `, [createHash("sha256").update(value).digest("hex")]);
    await page.goto("/herregistrasi");
    await page.waitForURL(loginRoute);
    await page.context().clearCookies();
  });

  await t.test("account mutations require Super Admin and take effect on the next request", async () => {
    const petugas = "petugas.uji";
    await signIn(page, "superadmin", changedPasswords.superadmin);
    await manageLink(page).click();
    await page.getByRole("heading", { name: "Daftar akun" }).waitFor();
    const created = await fillNewAccount(page, petugas, "faculty", "22");

    const other = await openPage();
    for (const username of ["admin", "admin.feb"]) {
      await signIn(other, username, changedPasswords[username]);
      assert.equal(await manageLink(other).count(), 0);
      await other.goto(directory);
      await other.getByRole("alert").getByText(/Akses ditolak/).waitFor();
      assert.equal(await other.getByRole("table").count(), 0);
      await replayAccountAction(other, created.request);
      await logOut(other);
    }

    await signIn(other, petugas, created.password, passwordRoute);
    await changePassword(other, newPassword());
    await other.waitForURL(origin + "/");
    await manageUser(page, petugas).click();
    const editor = page.getByRole("region", { name: "Edit akun" });
    await editor.locator("[name=facultyCode]").selectOption("12");
    await editor.getByRole("button", { name: "Simpan perubahan" }).click();
    await message(page, "Perubahan akun disimpan.");
    await other.goto("/nilai");
    assert.equal(await facultyFilter(other).inputValue(), economics.label);
    const profile = other.locator("#profile-menu");
    const facultyName = profile.getByText(economics.label, { exact: true });
    await profile.waitFor({ state: "hidden" });
    await profileButton(other).hover();
    await facultyName.waitFor({ state: "visible" });
    await profile.getByRole("link", { name: "Ganti kata sandi" }).hover();
    assert.ok(await facultyName.isVisible());
    await other.keyboard.press("Escape");
    await profile.waitFor({ state: "hidden" });
    await editor.getByRole("checkbox", { name: "SMUP dan PMB" }).uncheck();
    await editor.getByRole("checkbox", { name: "Herregistrasi dan KRS" }).uncheck();
    await editor.getByRole("button", { name: "Simpan perubahan" }).click();
    await page.getByRole("row").filter({ hasText: petugas }).getByRole("cell", { name: "Nilai Mahasiswa", exact: true }).waitFor();
    assert.equal(await editor.locator("[name=role]").inputValue(), "faculty");
    assert.equal(await editor.locator("[name=facultyCode]").inputValue(), "12");
    assert.equal(await editor.getByRole("checkbox", { name: "SMUP dan PMB" }).isChecked(), false);
    assert.equal(await editor.getByRole("checkbox", { name: "Herregistrasi dan KRS" }).isChecked(), false);
    assert.ok(await editor.getByRole("checkbox", { name: "Nilai Mahasiswa" }).isChecked());
    const repeatedSave = page.waitForResponse((response) => actionPost(response.request()));
    await editor.getByRole("button", { name: "Simpan perubahan" }).click();
    await repeatedSave;
    await message(page, "Perubahan akun disimpan.");
    assert.equal(await editor.locator("[name=role]").inputValue(), "faculty");
    assert.equal(await editor.locator("[name=facultyCode]").inputValue(), "12");
    await other.goto("/pmb");
    await other.waitForURL(origin + "/nilai");
    assert.equal(await other.getByRole("link", { name: "Keketatan SMUP", exact: true }).count(), 0);
    assert.equal(await other.getByRole("link", { name: "Herregistrasi & KRS", exact: true }).count(), 0);
    await editor.locator("[name=role]").selectOption("admin");
    await editor.getByRole("button", { name: "Simpan perubahan" }).click();
    await page.getByRole("row").filter({ hasText: petugas }).getByRole("cell", { name: "Admin", exact: true }).waitFor();
    await other.goto("/nilai");
    assert.ok(await facultyFilter(other).isEnabled());

    page.on("dialog", (dialog) => void dialog.accept());
    await editor.getByRole("button", { name: "Reset kata sandi" }).click();
    await message(page, "Kata sandi sementara dibuat.");
    const temporary = await page.getByRole("status").locator("code").innerText();
    await page.getByRole("button", { name: "Tutup", exact: true }).click();
    await other.goto("/nilai");
    await other.waitForURL(loginRoute);
    await signIn(other, petugas, temporary, passwordRoute);
    const replacement = newPassword();
    await changePassword(other, replacement);
    await other.waitForURL(origin + "/");

    await manageUser(page, petugas).click();
    await editor.getByRole("button", { name: "Nonaktifkan akun" }).click();
    await message(page, "Akun dinonaktifkan.");
    await other.goto("/nilai");
    await other.waitForURL(loginRoute);
    await enterCredentials(other, petugas, replacement);
    await other.getByRole("alert").getByText(/Username atau kata sandi salah/).waitFor();
    await editor.getByRole("button", { name: "Aktifkan akun" }).click();
    await message(page, "Akun diaktifkan.");
    await signIn(other, petugas, replacement);
    await profileButton(other).click();
    await other.getByRole("link", { name: "Ganti kata sandi", exact: true }).click();
    await other.waitForURL("**/profil");
    const updatedPassword = newPassword();
    await other.getByLabel("Kata sandi saat ini", { exact: true }).fill(newPassword());
    await changePassword(other, updatedPassword);
    await other.getByText("Kata sandi saat ini salah.", { exact: true }).waitFor();
    await other.getByLabel("Kata sandi saat ini", { exact: true }).fill(replacement);
    await changePassword(other, updatedPassword);
    await other.getByText("Kata sandi berhasil diubah.", { exact: true }).waitFor();
    await logOut(other);
    await signIn(other, petugas, updatedPassword);
    await other.context().close();
    await logOut(page);
  });

  await t.test("a database error shows the failure message and the dashboard can recover", async () => {
    await signIn(page, "admin", changedPasswords.admin);
    await db.exec("ALTER TABLE nilai_mahasiswa RENAME TO nilai_mahasiswa_unavailable");
    try {
      await page.goto("/nilai");
      await page.getByRole("heading", { name: "Data dashboard gagal dimuat" }).waitFor();
      assert.equal(await page.getByText("Transaksi Mata Kuliah", { exact: true }).count(), 0);
    } finally {
      await db.exec("ALTER TABLE nilai_mahasiswa_unavailable RENAME TO nilai_mahasiswa");
    }
    await page.getByRole("button", { name: "Muat ulang" }).click();
    await expectKpi(page, dashboards[3].kpi, await countRows(db, dashboards[3]));
    await logOut(page);
  });

  await t.test("concurrent mutations cannot remove the last active Super Admin", async () => {
    await signIn(page, "superadmin", changedPasswords.superadmin);
    await manageLink(page).click();
    const second = await fillNewAccount(page, "superadmin.uji", "super_admin");
    const other = await openPage();
    await signIn(other, "superadmin.uji", second.password, passwordRoute);
    await changePassword(other, newPassword());
    await other.waitForURL(origin + "/");
    await manageLink(other).click();

    await manageUser(page, "superadmin").click();
    await manageUser(other, "superadmin.uji").click();
    const editor = page.getByRole("region", { name: "Edit akun" });
    await editor.locator("[name=role]").selectOption("admin");
    other.on("dialog", (dialog) => void dialog.accept());
    const updates = [page, other].map((tab) => tab.waitForResponse((response) => actionPost(response.request())));
    await Promise.all([
      editor.getByRole("button", { name: "Simpan perubahan" }).click(),
      other.getByRole("button", { name: "Nonaktifkan akun" }).click(),
    ]);
    await Promise.all(updates);
    const { rows } = await db.query("SELECT username FROM dashboard_access.accounts WHERE is_active AND role = 'super_admin'");
    assert.equal(rows.length, 1);
    const survivingTab = rows[0].username === "superadmin" ? page : other;
    await survivingTab.getByRole("alert").getByText("Minimal harus ada satu Super Admin aktif.").waitFor();
  });
});
