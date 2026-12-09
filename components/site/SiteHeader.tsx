import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function SiteHeader({
  dashboardNavigation,
  profile,
}: {
  dashboardNavigation?: ReactNode;
  profile?: ReactNode;
}) {
  const logo = (
    <Image
      src="/logo-unpad-duo.svg"
      alt="Logo Universitas Padjadjaran"
      width={220}
      height={55}
      className="h-7 w-auto shrink-0 sm:h-9"
      unoptimized
    />
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-glass backdrop-blur-[16.291px]">
      <div className="h-2 bg-primary sm:h-2.5" />
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {dashboardNavigation}
          {dashboardNavigation ? (
            <Link href="/" aria-label="Beranda" className="flex shrink-0 items-center">
              {logo}
            </Link>
          ) : logo}
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-primary/40 bg-primary-subtle px-3 py-1 text-xs font-semibold text-ink sm:inline-block">
            Portal Analitik Akademik
          </span>
          {profile}
        </div>
      </div>
    </header>
  );
}
