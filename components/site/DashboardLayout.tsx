"use client";

import { useState } from "react";
import {
  DashboardLoadingOverlay,
  DashboardLoadingProvider,
} from "@/components/dashboard/LoadingPopup";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";

export default function DashboardLayout({
  children,
  canManageAccounts,
  dashboardMask,
  profileName,
}: {
  children: React.ReactNode;
  canManageAccounts: boolean;
  dashboardMask: number;
  profileName: string;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <DashboardLoadingProvider>
      <div className="flex min-h-screen flex-col bg-surface-alt">
        <Navbar
          profileName={profileName}
          onToggleMobileSidebar={() => setIsMobileOpen((prev) => !prev)}
          onToggleDesktopSidebar={() => setIsCollapsed((prev) => !prev)}
        />

        <div className="flex flex-1 min-w-0">
          <Sidebar
            canManageAccounts={canManageAccounts}
            dashboardMask={dashboardMask}
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
            isMobileOpen={isMobileOpen}
            onCloseMobile={() => setIsMobileOpen(false)}
          />

          <div className="relative flex flex-1 flex-col min-w-0">
            <main className="flex-1 min-w-0">{children}</main>
            <Footer />
            <DashboardLoadingOverlay />
          </div>
        </div>
      </div>
    </DashboardLoadingProvider>
  );
}
