import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";

export const Route = createFileRoute("/scholarships")({
  head: () => ({
    meta: [
      { title: "Scholarships matched to you — EduPath Telangana" },
      { name: "description", content: "Government and private scholarships for Telangana students. Auto-matched to your category, gender, course and family income." },
      { property: "og:title", content: "Scholarships — EduPath Telangana" },
      { property: "og:description", content: "ePASS, NSP, Pragati and more — personalised to your profile." },
    ],
  }),
  component: ScholarshipsPage,
});

type Scholarship = {
  id: string; name: string; provider: string; description: string | null;
  eligible_categories: string[] | null; eligible_genders: string[] | null;
  max_annual_income: number | null; eligible_courses: string[] | null;
  amount: string | null; deadline: string | null; official_url: string | null;
};

type Profile = {
  category: string | null; gender: string | null; annual_family_income: number | null; preferred_courses: string[] | null;
};

function ScholarshipsPage() {
  const { user } = useAuth();
  const [all, setAll] = useState<Scholarship[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [showOnlyMatched, setShowOnlyMatched] = useState(true);

  useEffect(() => {
    supabase.from("scholarships").select("*").order("deadline", { ascending: true, nullsFirst: false }).then(({ data }) => {
      setAll((data as Scholarship[]) || []);
    });
  }, []);

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    supabase.from("profiles").select("category, gender, annual_family_income, preferred_courses").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile(data as Profile);
    });
  }, [user]);

  const matches = (s: Scholarship) => {
    if (!profile) return false;
    if (s.eligible_categories?.length && profile.category && !s.eligible_categories.includes(profile.category)) return false;
    if (s.eligible_genders?.length && profile.gender && !s.eligible_genders.includes(profile.gender)) return false;
    if (s.max_annual_income && profile.annual_family_income && profile.annual_family_income > s.max_annual_income) return false;
    return true;
  };

  const visible = profile && showOnlyMatched ? all.filter(matches) : all;

  return (
    <PageShell>
      <PageHeader eyebrow="Module 04" title="Scholarship Hub" description="Government and private grants — auto-matched to your category, gender and family income when you sign in." />

      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          {!user && (
            <div className="mb-8 border border-gold/40 bg-accent p-6">
              <p className="text-sm">
                <Link to="/auth" className="font-bold text-gold underline">Sign in</Link> and complete your profile to see scholarships matched to your category, gender and income.
              </p>
            </div>
          )}
          {user && profile && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-border bg-paper p-4">
              <div className="text-sm text-muted-foreground">
                Matching against: <strong className="text-foreground">{profile.category ?? "—"}</strong> • <strong className="text-foreground">{profile.gender ?? "—"}</strong> • income ₹{profile.annual_family_income?.toLocaleString() ?? "—"}
                {(!profile.category || !profile.gender) && <Link to="/profile" className="ml-2 text-gold underline">Complete profile</Link>}
              </div>
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
                <input type="checkbox" checked={showOnlyMatched} onChange={(e) => setShowOnlyMatched(e.target.checked)} />
                Only matched
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 gap-px bg-border md:grid-cols-2">
            {visible.map((s) => (
              <article key={s.id} className="bg-card p-8">
                <div className="text-[10px] font-bold uppercase tracking-widest text-gold">{s.provider}</div>
                <h3 className="mt-1 font-serif text-xl font-bold">{s.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.description}</p>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
                  <div>
                    <div className="font-bold uppercase tracking-widest text-muted-foreground">Amount</div>
                    <div className="mt-1 font-semibold">{s.amount ?? "—"}</div>
                  </div>
                  <div>
                    <div className="font-bold uppercase tracking-widest text-muted-foreground">Deadline</div>
                    <div className="mt-1 font-semibold">{s.deadline ?? "—"}</div>
                  </div>
                </div>

                {s.eligible_categories && (
                  <div className="mt-4 flex flex-wrap gap-1">
                    {s.eligible_categories.map((c) => (
                      <span key={c} className="bg-secondary px-2 py-0.5 text-[10px] font-medium">{c.replace("_", "-")}</span>
                    ))}
                  </div>
                )}

                {s.official_url && (
                  <a href={s.official_url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-[11px] font-bold uppercase tracking-widest text-gold hover:underline">
                    Apply on official portal →
                  </a>
                )}
              </article>
            ))}
            {visible.length === 0 && (
              <div className="col-span-full bg-card p-16 text-center text-muted-foreground">
                {profile && showOnlyMatched
                  ? "No scholarships match your current profile. Try unchecking 'Only matched' or update your profile."
                  : "No scholarships available."}
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
