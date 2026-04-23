import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/colleges")({
  head: () => ({
    meta: [
      { title: "College Directory — Telangana | EduPath" },
      { name: "description", content: "Browse engineering, medical and degree colleges across Telangana. Filter by district, type, fees and NIRF rank." },
      { property: "og:title", content: "Telangana College Directory — EduPath" },
      { property: "og:description", content: "Verified profiles of colleges across all 33 districts of Telangana." },
    ],
  }),
  component: CollegesPage,
});

type College = {
  id: string; name: string; code: string | null; slug: string; district: string; city: string | null;
  type: string; courses_offered: string[] | null; fees_min: number | null; fees_max: number | null;
  nirf_rank: number | null; established_year: number | null; website: string | null;
  description: string | null; facilities: string[] | null;
};

function CollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState<string>("all");
  const [type, setType] = useState<string>("all");

  useEffect(() => {
    supabase.from("colleges").select("*").order("nirf_rank", { ascending: true, nullsFirst: false }).then(({ data }) => {
      setColleges((data as College[]) || []);
    });
  }, []);

  const districts = useMemo(() => Array.from(new Set(colleges.map((c) => c.district))).sort(), [colleges]);

  const filtered = colleges.filter((c) => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (district !== "all" && c.district !== district) return false;
    if (type !== "all" && c.type !== type) return false;
    return true;
  });

  return (
    <PageShell>
      <PageHeader eyebrow="Institutions" title="College Directory" description="Verified profiles of colleges across the 33 districts of Telangana — filter by district, type and rank." />

      <section className="bg-card py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-3 border border-border bg-paper p-4 md:grid-cols-4">
            <Input placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-sm" />
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger className="rounded-sm"><SelectValue placeholder="District" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All districts</SelectItem>
                {districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="rounded-sm"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="government">Government</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="autonomous">Autonomous</SelectItem>
                <SelectItem value="aided">Aided</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center justify-end text-xs font-bold uppercase tracking-widest text-muted-foreground">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-px bg-border md:grid-cols-2">
            {filtered.map((c) => (
              <article key={c.id} className="bg-card p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-gold">{c.type} • {c.district}</div>
                    <h3 className="mt-1 font-serif text-xl font-bold">{c.name}</h3>
                    {c.code && <div className="mt-1 text-xs text-muted-foreground">Code: {c.code}</div>}
                  </div>
                  {c.nirf_rank && (
                    <div className="border border-border bg-paper px-3 py-2 text-center">
                      <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">NIRF</div>
                      <div className="font-serif text-2xl font-bold tabular-nums">{c.nirf_rank}</div>
                    </div>
                  )}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
                  <div>
                    <div className="font-bold uppercase tracking-widest text-muted-foreground">Fees / yr</div>
                    <div className="mt-1 font-semibold tabular-nums">
                      {c.fees_min && c.fees_max ? `₹${(c.fees_min/1000).toFixed(0)}k–${(c.fees_max/1000).toFixed(0)}k` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold uppercase tracking-widest text-muted-foreground">Established</div>
                    <div className="mt-1 font-semibold tabular-nums">{c.established_year ?? "—"}</div>
                  </div>
                </div>
                {c.courses_offered && (
                  <div className="mt-4 flex flex-wrap gap-1">
                    {c.courses_offered.slice(0, 5).map((co) => (
                      <span key={co} className="bg-secondary px-2 py-0.5 text-[10px] font-medium">{co}</span>
                    ))}
                  </div>
                )}
                {c.website && (
                  <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-[11px] font-bold uppercase tracking-widest text-gold hover:underline">
                    Visit official site →
                  </a>
                )}
              </article>
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full bg-card p-16 text-center text-muted-foreground">
                No colleges match these filters.
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
