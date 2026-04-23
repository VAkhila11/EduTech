import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, PageHeader } from "@/components/PageShell";

export const Route = createFileRoute("/exams")({
  head: () => ({
    meta: [
      { title: "Entrance Exams — EAMCET, NEET, JEE | EduPath Telangana" },
      { name: "description", content: "Eligibility, syllabus, and important dates for TS EAMCET, NEET-UG, JEE Main and ICAR AIEEA." },
      { property: "og:title", content: "Entrance Exams — EduPath Telangana" },
      { property: "og:description", content: "Complete information on every major entrance exam Telangana students need." },
    ],
  }),
  component: ExamsPage,
});

type Exam = {
  id: string; name: string; full_name: string; conducting_body: string | null;
  eligibility: string; syllabus: string | null; important_dates: Record<string, string> | null;
  official_url: string | null; description: string | null;
};

function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  useEffect(() => {
    supabase.from("exams").select("*").order("name").then(({ data }) => setExams((data as unknown as Exam[]) || []));
  }, []);

  return (
    <PageShell>
      <PageHeader eyebrow="Examinations" title="Entrance Exam Portal" description="Authoritative, up-to-date information on every entrance examination relevant to Telangana students." />
      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl space-y-px bg-border px-0">
          {exams.map((e) => (
            <article key={e.id} className="bg-card px-6 py-12 lg:px-12">
              <div className="mx-auto max-w-7xl grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <div className="mb-3 inline-flex border-l-2 border-gold pl-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">{e.conducting_body}</span>
                  </div>
                  <h2 className="font-serif text-3xl font-semibold">{e.name}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{e.full_name}</p>
                  {e.official_url && (
                    <a href={e.official_url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-xs font-bold uppercase tracking-widest text-gold hover:underline">
                      Official site →
                    </a>
                  )}
                </div>
                <div className="lg:col-span-8 space-y-6">
                  <p className="leading-relaxed">{e.description}</p>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="border border-border bg-paper p-5">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Eligibility</div>
                      <p className="mt-2 text-sm">{e.eligibility}</p>
                    </div>
                    <div className="border border-border bg-paper p-5">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Syllabus</div>
                      <p className="mt-2 text-sm">{e.syllabus}</p>
                    </div>
                  </div>
                  {e.important_dates && (
                    <div className="border border-border bg-paper p-5">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Important dates</div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {Object.entries(e.important_dates).map(([k, v]) => (
                          <div key={k} className="flex justify-between border-b border-border pb-1">
                            <span className="text-xs font-semibold capitalize">{k.replace(/_/g, " ")}</span>
                            <span className="text-xs font-mono">{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
