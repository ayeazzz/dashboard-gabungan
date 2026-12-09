"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/access-actions";
import SiteHeader from "./SiteHeader";

interface NavbarProps {
  profileName: string;
  onToggleMobileSidebar?: () => void;
  onToggleDesktopSidebar?: () => void;
}

export default function Navbar({
  profileName,
  onToggleMobileSidebar,
  onToggleDesktopSidebar,
}: NavbarProps) {
  const [profileMenu, setProfileMenu] = useState<"hover" | "click" | null>(null);
  const profileContainer = useRef<HTMLDivElement>(null);
  const profileButton = useRef<HTMLButtonElement>(null);
  const profileOpen = profileMenu !== null;

  useEffect(() => {
    if (!profileOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !profileContainer.current?.contains(event.target)) {
        setProfileMenu(null);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setProfileMenu(null);
      if (profileContainer.current?.contains(document.activeElement)) profileButton.current?.focus();
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen]);

  return (
    <SiteHeader
      dashboardNavigation={
        <>
          {/* Tombol Hamburger di Mobile */}
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface-alt active:bg-primary-subtle md:hidden"
            aria-label="Buka navigasi dashboard"
          >
            <svg
              className="size-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Tombol Toggle Sidebar di Desktop */}
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            className="hidden items-center justify-center rounded-lg p-2 text-ink-muted hover:bg-surface-alt hover:text-ink md:flex"
            aria-label="Toggle sidebar"
            title="Sembunyikan / Tampilkan Sidebar"
          >
            <svg
              className="size-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </button>

        </>
      }
      profile={
          <div
            ref={profileContainer}
            className="relative"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setProfileMenu((current) => current ?? "hover");
            }}
            onPointerLeave={() => setProfileMenu((current) => current === "hover" ? null : current)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setProfileMenu(null);
            }}
          >
            <button
              ref={profileButton}
              type="button"
              aria-label="Menu profil"
              aria-controls="profile-menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileMenu((current) => current === "click" ? null : "click")}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-alt aria-expanded:bg-primary-subtle"
            >
              <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <circle cx="12" cy="8" r="3.5" />
                <path strokeLinecap="round" d="M5 20v-1a7 7 0 0 1 14 0v1" />
              </svg>
            </button>
            <div id="profile-menu" hidden={!profileOpen} className="absolute right-0 top-full w-72 max-w-[calc(100vw-2rem)] pt-2">
              <div className="rounded-lg border border-border bg-surface p-1 shadow-card">
                <div className="border-b border-border px-3 py-2 text-sm font-semibold wrap-anywhere">{profileName}</div>
                <Link href="/profil" className="block rounded-md px-3 py-2 text-sm hover:bg-surface-alt" onClick={() => setProfileMenu(null)}>
                  Ganti kata sandi
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-surface-alt">
                    Keluar
                  </button>
                </form>
              </div>
            </div>
          </div>
      }
    />
  );
}
