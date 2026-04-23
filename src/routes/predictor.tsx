import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/predictor")({
  head: () => ({
    meta: [
      { title: "College Predictor — TS EAMCET / NEET | EduPath" },
      { name: "description", content: "Enter your rank, category and gender. Get Safe / Moderate / Aspirational college recommendations based on 3 years of cutoff data." },
      { property: "og:title", content: "College Predictor — EduPath Telangana" },
      { property: "og:description", content: "Smart Safe/Moderate/Aspirational predictions powered by 3 years of historical cutoffs." },
    ],
  }),
  component: PredictorPage,
});

type Result = {
  college_id: string; name: string; district: string; type: string;
  branch: string; closing_rank: number; year: number; bucket: "safe" | "moderate" | "aspirational";
};

const CATEGORIES = ["OC", "BC_A", "BC_B", "BC_C", "BC_D", "BC_E", "SC", "ST", "EWS"] as const;
const GENDERS = ["male", "female", "other"] as const;

function PredictorPage() {
  const [exam, setExam] = useState<"eamcet" | "neet">("eamcet");
  const [branch, setBranch] = useState("CSE");
  const [rank, setRank] = useState<number | "">("");
  const [category, setCategory] = useState<string>("OC");
  const [gender, setGender] = useState<string>("male");
  const [results, setResults] = useState<Result[] | null>(null);
  const [loading, setLoading] = useState(false);

  const branches = exam === "eamcet" ? ["CSE", "ECE"] : ["MBBS"];

  const predict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rank) return;
    setLoading(true);
    setResults(null);

    // Get latest year cutoffs matching exam/branch/category/gender
    const { data, error } = await supabase
      .from("cutoffs")
      .select("college_id, exam_slug, branch, category, gender, year, closing_rank, colleges(name, district, type)")
      .eq("exam_slug", exam)
      .eq("branch", branch)
      .eq("category", category as "OC")
      .eq("gender", gender as "male")
      .order("year", { ascending: false });

    setLoading(false);
    if (error) return;

    // For each college keep latest-year row, average of last 3 years for stability
    const byCollege = new Map<string, { rows: typeof data; college: { name: string; district: string; type: string } }>();
    for (const row of data || []) {
      const key = row.college_id;
      const college = row.colleges as unknown as { name: string; district: string; type: string };
      if (!byCollege.has(key)) byCollege.set(key, { rows: [], college });
      byCollege.get(key)!.rows.push(row);
    }

    const out: Result[] = [];
    for (const [cid, { rows, college }] of byCollege) {
      const avg = rows.slice(0, 3).reduce((s, r) => s + r.closing_rank, 0) / Math.min(rows.length, 3);
      const userRank = Number(rank);
      let bucket: Result["bucket"];
      if (userRank <= avg * 0.85) bucket = "safe";
      else if (userRank <= avg * 1.1) bucket = "moderate";
      else if (userRank <= avg * 1.5) bucket = "aspirational";
      else continue;
      out.push({
        college_id: cid, name: college.name, district: college.district, type: college.type,
        branch, closing_rank: Math.round(avg), year: rows[0].year, bucket,
      });
    }
    out.sort((a, b) => a.closing_rank - b.closing_rank);
    setResults(out);
  };

  const groups = {
    safe: results?.filter((r) => r.bucket === "safe") || [],
    moderate: results?.filter((r) => r.bucket === "moderate") || [],
    aspirational: results?.filter((r) => r.bucket === "aspirational") || [],
  };

  return (
    <PageShell>
      <PageHeader eyebrow="Module 02" title="College Predictor" description="Data-driven admission estimation using the last 3 years of official cutoff data." />

      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <form onSubmit={predict} className="grid gap-4 border border-border bg-paper p-6 md:grid-cols-5">
            <div>
              <Label className="text-[10px] font-bold uppercase tracking-widest">Exam</Label>
              <Select value={exam} onValueChange={(v) => { setExam(v as "eamcet" | "neet"); setBranch(v === "eamcet" ? "CSE" : "MBBS"); }}>
                <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="eamcet">TS EAMCET</SelectItem>
                  <SelectItem value="neet">NEET-UG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] font-bold uppercase tracking-widest">Branch</Label>
              <Select value={branch} onValueChange={setBranch}>
                <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{branches.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] font-bold uppercase tracking-widest">Your rank</Label>
              <Input type="number" min={1} value={rank} onChange={(e) => setRank(e.target.value ? Number(e.target.value) : "")} required className="mt-1 rounded-sm" placeholder="e.g. 5000" />
            </div>
            <div>
              <Label className="text-[10px] font-bold uppercase tracking-widest">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c.replace("_", "-")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] font-bold uppercase tracking-widest">Gender</Label>
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{GENDERS.map((g) => <SelectItem key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="md:col-span-5">
              <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground md:w-auto md:px-12">
                {loading ? "Predicting..." : "Run prediction"}
              </Button>
            </div>
          </form>

          {results && (
            <div className="mt-12 space-y-12">
              {(["safe", "moderate", "aspirational"] as const).map((bucket) => {
                const colors = {
                  safe: { label: "Safe", desc: "High likelihood of admission", border: "border-green-700/30", text: "text-green-800" },
                  moderate: { label: "Moderate", desc: "Realistic — apply with confidence", border: "border-amber-700/30", text: "text-amber-800" },
                  aspirational: { label: "Aspirational", desc: "Reach colleges — worth trying", border: "border-rose-700/30", text: "text-rose-800" },
                }[bucket];
                const items = groups[bucket];
                return (
                  <div key={bucket}>
                    <div className={`mb-6 border-l-4 pl-4 ${colors.border}`}>
                      <h3 className={`font-serif text-2xl font-semibold ${colors.text}`}>{colors.label} ({items.length})</h3>
                      <p className="text-sm text-muted-foreground">{colors.desc}</p>
                    </div>
                    {items.length === 0 ? (
                      <p className="border border-dashed border-border bg-paper p-6 text-sm text-muted-foreground">No colleges in this bucket for your inputs.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
                        {items.map((r) => (
                          <div key={r.college_id} className="bg-card p-6">
                            <div className="text-[10px] font-bold uppercase tracking-widest text-gold">{r.type} • {r.district}</div>
                            <h4 className="mt-1 font-serif text-lg font-bold">{r.name}</h4>
                            <div className="mt-3 flex justify-between border-t border-border pt-3 text-xs">
                              <span className="font-bold uppercase tracking-widest text-muted-foreground">Avg closing</span>
                              <span className="font-mono font-bold tabular-nums">{r.closing_rank.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {results.length === 0 && (
                <div className="border border-border bg-paper p-12 text-center">
                  <p className="text-muted-foreground">No matching cutoff data. Try adjusting your rank or branch — we currently have seed data for CSE/ECE (EAMCET) and MBBS (NEET) at major Telangana colleges.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
