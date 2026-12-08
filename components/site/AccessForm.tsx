"use client";

import { useActionState } from "react";
import { changePasswordAction, loginAction } from "@/app/access-actions";

const field = "w-full rounded-lg border border-border bg-white px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function AccessForm({ changePassword = false }: { changePassword?: boolean }) {
  const [error, action, pending] = useActionState(changePassword ? changePasswordAction : loginAction, null);

  return (
    <form action={action} className="space-y-4">
      {!changePassword && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Username</span>
          <input className={field} name="username" autoComplete="username" autoCapitalize="none" maxLength={64} required />
        </label>
      )}
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{changePassword ? "Kata sandi baru" : "Kata sandi"}</span>
        <input
          className={field}
          name="password"
          type="password"
          autoComplete={changePassword ? "new-password" : "current-password"}
          minLength={changePassword ? 12 : undefined}
          maxLength={128}
          required
        />
      </label>
      {changePassword && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Konfirmasi kata sandi</span>
          <input className={field} name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60">
        {pending ? "Memproses…" : changePassword ? "Simpan kata sandi" : "Masuk"}
      </button>
    </form>
  );
}
