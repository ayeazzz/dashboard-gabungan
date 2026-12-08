import { Suspense, type ReactNode } from "react";
import { LoadingShell } from "@/components/dashboard/ui";
import DashboardLayout from "@/components/site/DashboardLayout";
import { requireDashboardSession } from "@/lib/access/session";

export const instant = false;

async function ProtectedDashboard({ children }: { children: ReactNode }) {
  const account = await requireDashboardSession();
  return <DashboardLayout canManageAccounts={account.role === "super_admin"}>{children}</DashboardLayout>;
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingShell />}>
      <ProtectedDashboard>{children}</ProtectedDashboard>
    </Suspense>
  );
}
