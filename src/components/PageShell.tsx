import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper text-foreground">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <header className="border-b border-border bg-paper py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {eyebrow && (
          <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-gold pl-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold">{eyebrow}</span>
          </div>
        )}
        <h1 className="max-w-[20ch] font-serif text-4xl font-semibold leading-[1.1] tracking-tight lg:text-6xl">{title}</h1>
        {description && <p className="mt-6 max-w-[65ch] text-lg leading-relaxed text-muted-foreground">{description}</p>}
      </div>
    </header>
  );
}
