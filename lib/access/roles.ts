export const roleLabels = {
  super_admin: "Super Admin",
  admin: "Admin",
  faculty: "Akun Fakultas",
} as const;

export type AccountRole = keyof typeof roleLabels;

export const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,63}$/;
