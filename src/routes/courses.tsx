import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, PageHeader } from "@/components/PageShell";

export const Route = createFileRoute("/courses")({
  head: () => ({
    meta: [
      { title: "Courses after Class 10 & 12 — EduPath Telangana" },
      { name: "description", content: "Browse Engineering, Medical, Diploma, Pharmacy, Commerce and Arts pathways. Eligibility, duration and career outcomes." },
      { property: "og:title", content: "Courses after Class 10 & 12 — EduPath Telangana" },
      { property: "og:description", content: "Every higher-education pathway available to Telangana students." },
    ],
  }),
  component: CoursesPage,
});

type Course = {
  id: string; name: string; slug: string; level: string; duration_years: number;
  eligibility: string; career_outcomes: string[] | null; description: string | null;
};

function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [filter, setFilter] = useState<"all" | "after_10" | "after_12">("all");

  useEffect(() => {
    supabase.from("courses").select("*").order("level").then(({ data }) => setCourses((data as Course[]) || []));
  }, []);

  const visible = courses.filter((c) => filter === "all" || c.level === filter);

  return (
    <PageShell>
      <PageHeader eyebrow="Pathways" title="Courses after Class 10 & 12" description="Every recognised higher-education pathway available to Telangana students — with eligibility, duration and career outcomes." />
      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="mb-10 flex gap-2">
            {(["all", "after_12", "after_10"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-sm border px-5 py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                  filter === f ? "official-seal border-primary text-primary-foreground" : "border-border bg-card hover:bg-paper"
                }`}
              >
                {f === "all" ? "All" : f === "after_12" ? "After Class 12" : "After Class 10"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
            {visible.map((c) => (
              <article key={c.id} className="bg-card p-8">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gold">
                    {c.level === "after_10" ? "After Class 10" : "After Class 12"}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-muted-foreground">{c.duration_years} yrs</span>
                </div>
                <h3 className="font-serif text-xl font-bold">{c.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                <div className="mt-6 border-t border-border pt-4">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Eligibility</div>
                  <p className="mt-1 text-sm">{c.eligibility}</p>
                </div>
                {c.career_outcomes && c.career_outcomes.length > 0 && (
                  <div className="mt-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Careers</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.career_outcomes.map((o) => (
                        <span key={o} className="bg-secondary px-2 py-1 text-[11px] font-medium">{o}</span>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
