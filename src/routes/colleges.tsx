import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/colleges")({
  head: () => ({
    meta: [
      { title: "College Directory — Telangana | EduPath" },
      { name: "description", content: "Search engineering, medical and degree colleges in Telangana. Search by code, course or facility with keyword highlighting." },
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

// Text Highlighting Component
function Highlight({ text, query }: { text: string; query: string }) {
  if (!text) return null;
  if (!query) return <>{text}</>;
  const parts = query.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return <>{text}</>;
  
  // Safe regex escaping
  const escapedParts = parts.map(p => p.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
  const regex = new RegExp(`(${escapedParts.join('|')})`, 'gi');
  const splitFragments = text.split(regex);
  
  return (
    <>
      {splitFragments.map((frag, i) => 
        regex.test(frag) ? (
          <mark key={i} className="bg-gold/30 text-foreground font-semibold px-0.5 rounded-xs">{frag}</mark>
        ) : (
          frag
        )
      )}
    </>
  );
}

function CollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [district, setDistrict] = useState<string>("all");
  const [type, setType] = useState<string>("all");

  // Debounce effect
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    supabase.from("colleges").select("*").order("nirf_rank", { ascending: true, nullsFirst: false }).then(({ data }) => {
      setColleges((data as College[]) || []);
    });
  }, []);

  const districts = useMemo(() => Array.from(new Set(colleges.map((c) => c.district))).sort(), [colleges]);

  // Tokenized multi-field matching search
  const filtered = useMemo(() => {
    return colleges.filter((c) => {
      // 1. District filter
      if (district !== "all" && c.district !== district) return false;
      
      // 2. Type filter
      if (type !== "all" && c.type !== type) return false;
      
      // 3. Search matching
      if (debouncedSearch) {
        const queryTerms = debouncedSearch.toLowerCase().split(/\s+/).filter(Boolean);
        
        // Every search word must match at least one field of the college
        return queryTerms.every(term => {
          const nameMatch = c.name.toLowerCase().includes(term);
          const codeMatch = c.code ? c.code.toLowerCase().includes(term) : false;
          const cityMatch = c.city ? c.city.toLowerCase().includes(term) : false;
          const districtMatch = c.district.toLowerCase().includes(term);
          const descMatch = c.description ? c.description.toLowerCase().includes(term) : false;
          
          // Check courses
          const coursesMatch = c.courses_offered 
            ? c.courses_offered.some(course => course.toLowerCase().includes(term)) 
            : false;
            
          // Check facilities
          const facilityMatch = c.facilities
            ? c.facilities.some(fac => fac.toLowerCase().includes(term))
            : false;

          return nameMatch || codeMatch || cityMatch || districtMatch || descMatch || coursesMatch || facilityMatch;
        });
      }
      
      return true;
    });
  }, [colleges, debouncedSearch, district, type]);

  // Quick Recommendations Click handlers
  const handleQuickSearch = (term: string) => {
    setSearch(term);
  };

  const clearFilters = () => {
    setSearch("");
    setDistrict("all");
    setType("all");
  };

  const hasActiveFilters = search !== "" || district !== "all" || type !== "all";

  return (
    <PageShell>
      <PageHeader eyebrow="Institutions" title="College Directory" description="Verified profiles of colleges across the 33 districts of Telangana — filter by district, type and rank." />

      <section className="bg-card py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          
          {/* Search Controls Panel */}
          <div className="border border-border bg-paper p-6 space-y-4">
            <div className="grid gap-3 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Input 
                  placeholder="Search by college name, code, courses (e.g. CSE), city or facility..." 
                  value={search} 
                  onChange={(e) => setSearch(e.target.value)} 
                  className="rounded-sm pr-8" 
                />
                {search && (
                  <button 
                    onClick={() => setSearch("")} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                )}
              </div>
              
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
            </div>

            {/* Quick Filter Recommendation Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40 text-xs">
              <span className="font-bold uppercase tracking-wider text-muted-foreground mr-1">Suggested Searches:</span>
              <button 
                onClick={() => handleQuickSearch("JNTU")}
                className="bg-card hover:bg-gold hover:text-white border border-border px-2.5 py-1 rounded-sm cursor-pointer transition-colors"
              >
                🔍 JNTU
              </button>
              <button 
                onClick={() => handleQuickSearch("CSE")}
                className="bg-card hover:bg-gold hover:text-white border border-border px-2.5 py-1 rounded-sm cursor-pointer transition-colors"
              >
                ⚡ CSE Program
              </button>
              <button 
                onClick={() => { setType("government"); setSearch(""); }}
                className="bg-card hover:bg-gold hover:text-white border border-border px-2.5 py-1 rounded-sm cursor-pointer transition-colors"
              >
                🏛 Government
              </button>
              <button 
                onClick={() => handleQuickSearch("Hostel")}
                className="bg-card hover:bg-gold hover:text-white border border-border px-2.5 py-1 rounded-sm cursor-pointer transition-colors"
              >
                🏡 Hostel Facility
              </button>
              <button 
                onClick={() => handleQuickSearch("Warangal")}
                className="bg-card hover:bg-gold hover:text-white border border-border px-2.5 py-1 rounded-sm cursor-pointer transition-colors"
              >
                📍 Warangal
              </button>
            </div>

            {/* Active Filter Badges */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-2 items-center text-xs">
                  <span className="font-bold text-muted-foreground uppercase tracking-widest">Active Filters:</span>
                  {search && (
                    <span className="bg-gold/10 border border-gold/30 text-gold px-2.5 py-1 rounded-sm flex items-center gap-1.5 font-medium">
                      Search: "{search}"
                      <button onClick={() => setSearch("")} className="hover:text-foreground font-bold font-mono">×</button>
                    </span>
                  )}
                  {district !== "all" && (
                    <span className="bg-gold/10 border border-gold/30 text-gold px-2.5 py-1 rounded-sm flex items-center gap-1.5 font-medium">
                      District: {district}
                      <button onClick={() => setDistrict("all")} className="hover:text-foreground font-bold font-mono">×</button>
                    </span>
                  )}
                  {type !== "all" && (
                    <span className="bg-gold/10 border border-gold/30 text-gold px-2.5 py-1 rounded-sm flex items-center gap-1.5 font-medium">
                      Type: {type[0].toUpperCase() + type.slice(1)}
                      <button onClick={() => setType("all")} className="hover:text-foreground font-bold font-mono">×</button>
                    </span>
                  )}
                </div>
                <button 
                  onClick={clearFilters}
                  className="text-xs font-bold uppercase tracking-wider text-red-700 hover:underline cursor-pointer"
                >
                  Clear All Filters ×
                </button>
              </div>
            )}
            
            <div className="text-right text-xs font-bold uppercase tracking-widest text-muted-foreground pt-1">
              Found {filtered.length} matching result{filtered.length === 1 ? "" : "s"}
            </div>
          </div>

          {/* Colleges List */}
          <div className="mt-8 grid grid-cols-1 gap-px bg-border md:grid-cols-2">
            {filtered.map((c) => (
              <article key={c.id} className="bg-card p-8 hover:bg-paper/50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-gold">
                      <Highlight text={c.type} query={debouncedSearch} /> • <Highlight text={c.district} query={debouncedSearch} />
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-bold">
                      <Highlight text={c.name} query={debouncedSearch} />
                    </h3>
                    {c.code && (
                      <div className="mt-1 text-xs text-muted-foreground font-mono">
                        Code: <Highlight text={c.code} query={debouncedSearch} />
                      </div>
                    )}
                  </div>
                  {c.nirf_rank && (
                    <div className="border border-border bg-paper px-3 py-2 text-center">
                      <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">NIRF</div>
                      <div className="font-serif text-2xl font-bold tabular-nums">{c.nirf_rank}</div>
                    </div>
                  )}
                </div>
                
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  <Highlight text={c.description || ""} query={debouncedSearch} />
                </p>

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
                
                {/* Courses Offered List */}
                {c.courses_offered && (
                  <div className="mt-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">Courses Offered</div>
                    <div className="flex flex-wrap gap-1">
                      {c.courses_offered.map((co) => (
                        <span key={co} className="bg-secondary text-foreground px-2 py-0.5 text-[10px] font-medium border border-border/30">
                          <Highlight text={co} query={debouncedSearch} />
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Facilities List */}
                {c.facilities && (
                  <div className="mt-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">Facilities</div>
                    <div className="flex flex-wrap gap-1">
                      {c.facilities.map((fac) => (
                        <span key={fac} className="bg-secondary/50 text-muted-foreground px-2 py-0.5 text-[9px] font-medium rounded-xs">
                          ✓ <Highlight text={fac} query={debouncedSearch} />
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {c.website && (
                  <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-[11px] font-bold uppercase tracking-widest text-gold hover:underline">
                    Visit official site →
                  </a>
                )}
              </article>
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full bg-card p-16 text-center text-muted-foreground">
                No colleges match these filters. Try searching for other courses like "CSE" or facilities like "Hostel".
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
