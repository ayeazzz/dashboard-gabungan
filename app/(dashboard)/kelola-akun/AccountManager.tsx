"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cellTd, cellTh } from "@/components/dashboard/ui";
import type { AccountFaculty, ManagedAccount } from "@/lib/access/accounts";
import { roleLabels, type AccountRole } from "@/lib/access/roles";
import { allDashboards, dashboardAccess } from "@/lib/access/dashboard-access";
import { manageAccountAction } from "./actions";

const field = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const secondaryButton = "rounded-lg border border-border px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-alt disabled:opacity-60";
const primaryButton = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60";

function AccountProfileForm({
  account,
  faculties,
  action,
  busy,
}: {
  account?: ManagedAccount;
  faculties: AccountFaculty[];
  action: (data: FormData) => void;
  busy: boolean;
}) {
  const [role, setRole] = useState<AccountRole>(account?.role ?? "faculty");
  const [displayName, setDisplayName] = useState(account?.display_name ?? "");
  const [username, setUsername] = useState("");
  const [facultyCode, setFacultyCode] = useState(account?.faculty_code ?? "");
  const [dashboardMask, setDashboardMask] = useState(account?.dashboard_mask ?? allDashboards);
  return (
    <form action={action} onReset={(event) => event.preventDefault()}>
      <input type="hidden" name="kind" value={account ? "update" : "create"} />
      {account && <input type="hidden" name="id" value={account.id} />}
      <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm font-medium">
          <span>Nama tampilan</span>
          <input name="displayName" className={field} value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={100} required />
        </label>
        {!account && (
          <label className="block space-y-1 text-sm font-medium">
            <span>Username</span>
            <input name="username" className={field} value={username} onChange={(event) => setUsername(event.target.value)} autoCapitalize="none" autoComplete="off" minLength={3} maxLength={64} required />
          </label>
        )}
        <label className="block space-y-1 text-sm font-medium">
          <span>Role</span>
          <select name="role" className={field} value={role} onChange={(event) => setRole(event.target.value as AccountRole)}>
            {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {role === "faculty" && (
          <label className="block space-y-1 text-sm font-medium">
            <span>Fakultas</span>
            <select name="facultyCode" className={field} value={facultyCode} onChange={(event) => setFacultyCode(event.target.value)} required>
              <option value="">Pilih fakultas</option>
              {faculties.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
        )}
        {role === "faculty" && (
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="mb-2 text-sm font-medium">Akses dashboard</legend>
            {dashboardAccess.map(({ flag, label }) => (
              <label key={flag} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="dashboard"
                  value={flag}
                  checked={(dashboardMask & flag) !== 0}
                  onChange={(event) => setDashboardMask((mask) => event.target.checked ? mask | flag : mask & ~flag)}
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButton} disabled={busy}>
            {account ? "Simpan perubahan" : "Buat akun"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function AccountEditor({
  account,
  faculties,
  close,
}: {
  account?: ManagedAccount;
  faculties: AccountFaculty[];
  close: () => void;
}) {
  const [state, action, pending] = useActionState(manageAccountAction, null);
  const success = state && "message" in state ? state : null;
  const busy = pending || Boolean(success?.password);
  const savedProfile = account
    ? JSON.stringify([account.display_name, account.role, account.faculty_code, account.dashboard_mask])
    : "new";

  return (
    <section className="rounded-card bg-surface p-4 shadow-card sm:p-5" aria-label={account ? "Edit akun" : "Tambah akun"}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">{account ? "Edit akun" : "Tambah akun"}</h2>
          {account && <p className="mt-1 text-sm text-ink-muted">{account.username}</p>}
        </div>
        <button type="button" className={secondaryButton} onClick={close} disabled={pending}>Tutup</button>
      </div>

      <AccountProfileForm key={savedProfile} account={account} faculties={faculties} action={action} busy={busy} />

      {account && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <form action={action} onSubmit={(event) => {
            if (!window.confirm("Buat kata sandi sementara dan akhiri sesi akun ini?")) event.preventDefault();
          }}>
            <input type="hidden" name="kind" value="reset" />
            <input type="hidden" name="id" value={account.id} />
            <button type="submit" disabled={busy} className={secondaryButton}>Reset kata sandi</button>
          </form>
          <form action={action} onSubmit={(event) => {
            if (account.is_active && !window.confirm("Nonaktifkan akun ini dan akhiri sesinya?")) event.preventDefault();
          }}>
            <input type="hidden" name="kind" value="status" />
            <input type="hidden" name="id" value={account.id} />
            <input type="hidden" name="active" value={String(!account.is_active)} />
            <button type="submit" disabled={busy} className={secondaryButton}>
              {account.is_active ? "Nonaktifkan akun" : "Aktifkan akun"}
            </button>
          </form>
        </div>
      )}

      {pending && <p role="status" className="mt-3 text-sm text-ink-muted">Menyimpan…</p>}
      {state && "error" in state && <p role="alert" className="mt-3 text-sm text-red-700">{state.error}</p>}
      {success && (
        <div role="status" className="mt-4 rounded-lg border border-primary/40 bg-primary-subtle p-3 text-sm text-ink">
          <p className="font-semibold">{success.message}</p>
          {success.password && (
            <>
              <p className="mt-1">Username <strong>{success.username}</strong></p>
              <p className="mt-1">Kata sandi sementara <code className="select-all break-all font-mono font-bold">{success.password}</code></p>
              <p className="mt-2">Salin sebelum menutup panel. Kata sandi harus diganti saat login berikutnya.</p>
            </>
          )}
          {success.mustSignIn && <Link href="/login" className="mt-2 inline-block font-semibold underline">Masuk kembali</Link>}
        </div>
      )}
    </section>
  );
}

export default function AccountManager({
  accounts,
  faculties,
  currentAccountId,
}: {
  accounts: ManagedAccount[];
  faculties: AccountFaculty[];
  currentAccountId: string;
}) {
  const [selection, setSelection] = useState<string | null>(null);
  const selected = accounts.find((account) => account.id === selection);
  const facultyLabels = new Map(faculties.map(({ code, label }) => [code, label]));

  return (
    <>
      {(selection === "create" || selected) && (
        <AccountEditor key={selection} account={selected} faculties={faculties} close={() => setSelection(null)} />
      )}
      <section className="rounded-card bg-surface p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">Daftar akun</h2>
          <button type="button" className={primaryButton} onClick={() => setSelection("create")}>Tambah akun</button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-alt">
              <tr>
                {["Nama", "Username", "Role", "Fakultas", "Dashboard", "Status", "Tindakan"].map((label) => (
                  <th key={label} scope="col" className={cellTh}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id} className="border-t border-border">
                  <td className={cellTd}>
                    {account.display_name}
                    {account.id === currentAccountId && <span className="ml-2 text-ink-muted">(Anda)</span>}
                  </td>
                  <td className={cellTd}>{account.username}</td>
                  <td className={cellTd}>{roleLabels[account.role]}</td>
                  <td className={cellTd}>{account.faculty_code ? facultyLabels.get(account.faculty_code) ?? account.faculty_code : "Semua"}</td>
                  <td className={cellTd}>
                    {account.role !== "faculty" || account.dashboard_mask === allDashboards
                      ? "Semua"
                      : dashboardAccess.filter(({ flag }) => (account.dashboard_mask & flag) !== 0).map(({ label }) => label).join(", ") || "Tidak ada"}
                  </td>
                  <td className={cellTd}>
                    <span className={account.is_active ? "font-medium text-emerald-800" : "text-ink-muted"}>
                      {account.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className={cellTd}>
                    <button type="button" className={secondaryButton} aria-label={`Kelola ${account.username}`} onClick={() => setSelection(account.id)}>
                      Kelola
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
