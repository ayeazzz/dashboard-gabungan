"use client";

import { useActionState } from "react";
import { changeOwnPasswordAction, changePasswordAction, loginAction } from "@/app/access-actions";

const field = "w-full rounded-lg border border-border bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function AccessForm({ changePassword = false, fromProfile = false }: {
  changePassword?: boolean;
  fromProfile?: boolean;
}) {
  const change = changePassword || fromProfile;
  const [error, action, pending] = useActionState(fromProfile ? changeOwnPasswordAction : change ? changePasswordAction : loginAction, null);

  return (
    <form action={action} className="space-y-4">
      {!change && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Username</span>
          <input className={field} name="username" autoComplete="username" autoCapitalize="none" maxLength={64} required />
        </label>
      )}
      {fromProfile && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Kata sandi saat ini</span>
          <input className={field} name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
        </label>
      )}
      <label className="block space-y-1.5 text-sm font-medium">
          <span>{change ? "Kata sandi baru" : "Kata sandi"}</span>
        <input
          className={field}
          name="password"
          type="password"
          autoComplete={change ? "new-password" : "current-password"}
          minLength={change ? 12 : undefined}
          maxLength={128}
          required
        />
      </label>
      {change && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Konfirmasi kata sandi</span>
          <input className={field} name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60">
        {pending ? "Memproses…" : change ? "Simpan kata sandi" : "Masuk"}
      </button>
    </form>
  );
}
