import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduPath Telangana — Higher Education Guidance for Class 10–12" },
      { name: "description", content: "The definitive roadmap for higher education in Telangana. Explore courses, exams, colleges, scholarships and a smart college predictor." },
      { property: "og:title", content: "EduPath Telangana — Higher Education Guidance" },
      { property: "og:description", content: "Verified courses, EAMCET/NEET/JEE info, college predictor and scholarships for Telangana students." },
    ],
  }),
  component: Index,
});

function Index() {
  const [stats, setStats] = useState({ colleges: 0, scholarships: 0, exams: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from("colleges").select("*", { count: "exact", head: true }),
      supabase.from("scholarships").select("*", { count: "exact", head: true }),
      supabase.from("exams").select("*", { count: "exact", head: true }),
    ]).then(([c, s, e]) => {
      setStats({ colleges: c.count || 0, scholarships: s.count || 0, exams: e.count || 0 });
    });
  }, []);

  const modules = [
    { num: "01", title: "Examination Portal", desc: "Comprehensive schedules, syllabus and dates for EAMCET, NEET, JEE Main and ICAR.", to: "/exams" as const, badge: "4 active exams" },
    { num: "02", title: "College Predictor", desc: "Data-driven estimation based on rank, category, gender — Safe / Moderate / Aspirational results.", to: "/predictor" as const, badge: "3 years cutoff data" },
    { num: "03", title: "College Directory", desc: `Verified profiles of ${stats.colleges || "all"} engineering, medical and degree colleges across Telangana districts.`, to: "/colleges" as const, badge: "Filter by district" },
    { num: "04", title: "Courses Catalogue", desc: "Every pathway after Class 10 and Class 12 — eligibility, duration and career outcomes.", to: "/courses" as const, badge: "10+ pathways" },
    { num: "05", title: "Scholarships", desc: "Government and private grants matched to your category, gender, course and family income.", to: "/scholarships" as const, badge: `${stats.scholarships || "Many"} grants` },
    { num: "06", title: "Support & FAQ", desc: "Searchable knowledge base. Submit your own queries to verified counsellors.", to: "/faq" as const, badge: "Expert helpdesk" },
  ];

  return (
    <PageShell>
      {/* Hero */}
      <header className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-16 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-gold pl-4">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Academic Year 2025-26</span>
              </div>
              <h1 className="max-w-[18ch] font-serif text-5xl font-semibold leading-[1.05] tracking-tight lg:text-7xl">
                The Definitive Roadmap for Higher Education.
              </h1>
              <p className="mt-8 max-w-[55ch] text-lg leading-relaxed text-muted-foreground">
                Empowering Telangana students from Class 10 to 12 with certified resources, real-time exam tracking, and verified institutional data — in one official-grade portal.
              </p>

              <div className="mt-12 flex flex-wrap gap-3">
                <Link to="/predictor">
                  <Button className="official-seal rounded-sm px-8 py-6 text-xs font-bold tracking-widest uppercase text-primary-foreground hover:opacity-90">
                    Try College Predictor
                  </Button>
                </Link>
                <Link to="/colleges">
                  <Button variant="outline" className="rounded-sm border-foreground px-8 py-6 text-xs font-bold tracking-widest uppercase">
                    Browse Colleges
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-4 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-muted-foreground/80">Trending:</span>
                <Link to="/exams" className="font-bold uppercase tracking-wider text-gold hover:underline">TS EAMCET 2025</Link>
                <Link to="/exams" className="font-bold uppercase tracking-wider text-gold hover:underline">NEET-UG</Link>
                <Link to="/scholarships" className="font-bold uppercase tracking-wider text-gold hover:underline">ePASS Scholarship</Link>
              </div>
            </div>

            <div className="relative hidden lg:col-span-5 lg:block">
              <div className="aspect-[4/5] overflow-hidden rounded-sm bg-muted">
                <img src="https://picsum.photos/seed/edupath-ts/800/1000" className="h-full w-full object-cover grayscale contrast-125 opacity-90" alt="Telangana University Building" />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/10" />
              </div>
              <div className="absolute -bottom-8 -left-8 border border-border bg-card p-8 shadow-xl">
                <div className="font-serif text-4xl font-bold tabular-nums">{stats.colleges || "12"}+</div>
                <div className="text-xs font-bold uppercase tracking-widest text-gold">Verified Institutions</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Modules */}
      <section className="border-t border-border bg-card py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="mb-16 flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
            <div>
              <h2 className="font-serif text-3xl font-semibold lg:text-4xl">Certification Modules</h2>
              <p className="mt-2 text-muted-foreground">Verified tools for every step of your academic journey.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
            {modules.map((m) => (
              <Link key={m.num} to={m.to} className="group bg-card p-10 transition-colors hover:bg-paper">
                <div className="mb-8 flex size-12 items-center justify-center border border-border font-bold transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                  {m.num}
                </div>
                <h3 className="font-serif text-xl font-bold">{m.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{m.desc}</p>
                <div className="mt-6 inline-block bg-secondary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground">
                  {m.badge}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
