export const dashboardAccess = [
  { flag: 1, label: "SMUP dan PMB", href: "/" },
  { flag: 2, label: "Herregistrasi dan KRS", href: "/herregistrasi" },
  { flag: 4, label: "Nilai Mahasiswa", href: "/nilai" },
] as const;

export type DashboardFlag = (typeof dashboardAccess)[number]["flag"];
export const allDashboards = 7;

export function dashboardHome(mask: number) {
  return dashboardAccess.find(({ flag }) => (mask & flag) !== 0)?.href ?? "/profil";
}
