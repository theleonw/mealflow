import type { ReactNode } from "react";
import { LEGAL_UPDATED } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="max-w-2xl legal-page">
      <h1 className="page-title mb-2">{title}</h1>
      <p className="subtle mb-8">Última actualización: {LEGAL_UPDATED}</p>
      <div className="grid gap-6 text-sm leading-relaxed">{children}</div>
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="section-title mb-2">{title}</h2>
      <div className="grid gap-2">{children}</div>
    </section>
  );
}
