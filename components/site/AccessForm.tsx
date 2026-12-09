"use client";

import { useActionState, useId, useState } from "react";
import { changeOwnPasswordAction, changePasswordAction, loginAction } from "@/app/access-actions";

const field = "w-full rounded-lg border border-border bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const demoAccounts = [
  { label: "Super Admin", username: "superadmin", password: "superadmin123" },
  { label: "Admin", username: "admin", password: "admin1234567" },
  { label: "Fakultas Keperawatan", username: "admin.keperawatan", password: "keperawatan123" },
] as const;

function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function PasswordField({
  label,
  name,
  autoComplete,
  minLength,
  maxLength,
  required,
  value,
  onChange,
}: {
  label: string;
  name: string;
  autoComplete: string;
  minLength?: number;
  maxLength: number;
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5 text-sm font-medium">
      <label htmlFor={id} className="block">{label}</label>
      <div className="relative">
        <input
          id={id}
          className={`${field} pr-10`}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required={required}
          {...(onChange ? { value: value ?? "", onChange: (event) => onChange(event.target.value) } : {})}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-ink-muted transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}

export default function AccessForm({ changePassword = false, fromProfile = false }: {
  changePassword?: boolean;
  fromProfile?: boolean;
}) {
  const change = changePassword || fromProfile;
  const [error, action, pending] = useActionState(fromProfile ? changeOwnPasswordAction : change ? changePasswordAction : loginAction, null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function fillDemoAccount(account: (typeof demoAccounts)[number]) {
    setUsername(account.username);
    setPassword(account.password);
  }

  return (
    <form action={action} className="space-y-4">
      {!change && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Username</span>
          <input
            className={field}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            maxLength={64}
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
      )}
      {fromProfile && (
        <PasswordField
          label="Kata sandi saat ini"
          name="currentPassword"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      )}
      <PasswordField
        label={change ? "Kata sandi baru" : "Kata sandi"}
        name="password"
        autoComplete={change ? "new-password" : "current-password"}
        minLength={change ? 12 : undefined}
        maxLength={128}
        required
        {...(!change ? { value: password, onChange: setPassword } : {})}
      />
      {change && (
        <PasswordField
          label="Konfirmasi kata sandi"
          name="confirmation"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60">
        {pending ? "Memproses…" : change ? "Simpan kata sandi" : "Masuk"}
      </button>
      {!change && (
        <div className="border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium text-ink-muted">Isi otomatis akun uji</p>
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((account) => {
              const selected = username === account.username && password === account.password;
              return (
                <button
                  key={account.username}
                  type="button"
                  disabled={pending}
                  onClick={() => fillDemoAccount(account)}
                  className={`flex-1 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${
                    selected
                      ? "border-primary bg-primary-subtle text-ink"
                      : "border-border bg-surface-alt text-ink hover:border-primary hover:bg-primary-subtle"
                  }`}
                >
                  {account.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
