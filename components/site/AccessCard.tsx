import Image from "next/image";
import type { ReactNode } from "react";

export default function AccessCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center border-t-8 border-primary px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-ink shadow-sm sm:p-8">
        <Image src="/logo-unpad-duo.svg" alt="Universitas Padjadjaran" width={176} height={44} className="mb-6 h-9 w-auto" unoptimized />
        <h1 className="mb-5 text-xl font-bold sm:text-2xl">{title}</h1>
        {children}
      </section>
    </main>
  );
}
