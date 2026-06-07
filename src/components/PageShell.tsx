import type { ReactNode } from "react";
import { useState } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { useAuth, type UserRole } from "@/lib/auth";

export function PageShell({ children }: { children: ReactNode }) {
  const { role, setRole, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-paper text-foreground relative">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />

      {/* GLOBAL FLOATING ACTIVE ROLE SWITCHER (FOR DEVELOPMENT/TESTING REVIEW) */}
      {user && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="relative">
            {isOpen && (
              <div className="absolute bottom-14 right-0 w-48 border border-gold bg-card/95 backdrop-blur-md p-3 shadow-2xl rounded-md space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gold border-b border-border pb-1 mb-2">
                  Select User Role
                </div>
                {(["student", "counsellor", "admin"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setRole(r);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left text-xs px-2.5 py-2 font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer flex items-center justify-between ${
                      role === r 
                        ? "bg-gold text-white" 
                        : "hover:bg-muted text-foreground/80 hover:text-foreground"
                    }`}
                  >
                    <span>
                      {r === "student" && "🎓 "}
                      {r === "counsellor" && "💬 "}
                      {r === "admin" && "⚙ "}
                      {r}
                    </span>
                    {role === r && <span className="text-[10px]">✓</span>}
                  </button>
                ))}
              </div>
            )}
            
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="official-seal border border-gold/40 text-white shadow-xl hover:scale-105 transition-all duration-200 px-4 py-3 rounded-full flex items-center gap-2 text-xs font-bold uppercase tracking-widest cursor-pointer embossed"
            >
              <span className="animate-pulse">🔄</span> Role: {role}
            </button>
          </div>
        </div>
      )}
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

