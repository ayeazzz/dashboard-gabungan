import Image from "next/image";
import type { ReactNode } from "react";
import SiteHeader from "./SiteHeader";

export default function AccessCard({
  title,
  children,
  showPortalHeader = false,
}: {
  title: string;
  children: ReactNode;
  showPortalHeader?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      {showPortalHeader && <SiteHeader />}
      <main className={`grid flex-1 place-items-center px-4 py-10 ${showPortalHeader ? "" : "border-t-8 border-primary"}`}>
        <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-ink shadow-sm sm:p-8">
          {!showPortalHeader && (
            <Image src="/logo-unpad-duo.svg" alt="Universitas Padjadjaran" width={176} height={44} className="mb-6 h-9 w-auto" unoptimized />
          )}
          <h1 className="mb-5 text-xl font-bold sm:text-2xl">{title}</h1>
          {children}
        </section>
      </main>
    </div>
  );
}
