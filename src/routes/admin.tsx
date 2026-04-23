import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Dashboard — EduPath Telangana" }] }),
  component: AdminPage,
});

type Query = {
  id: string; user_id: string; subject: string; question: string; answer: string | null;
  status: string; created_at: string;
};

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const nav = useNavigate();
  const [counts, setCounts] = useState({ colleges: 0, courses: 0, exams: 0, scholarships: 0, faqs: 0, queries: 0, openQueries: 0 });
  const [queries, setQueries] = useState<Query[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (loading) return;
    if (!user) nav({ to: "/auth", search: { redirect: "/admin" } });
    else if (!isAdmin) toast.error("Admin access required");
  }, [user, isAdmin, loading, nav]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      supabase.from("colleges").select("*", { count: "exact", head: true }),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("exams").select("*", { count: "exact", head: true }),
      supabase.from("scholarships").select("*", { count: "exact", head: true }),
      supabase.from("faqs").select("*", { count: "exact", head: true }),
      supabase.from("queries").select("*", { count: "exact", head: true }),
      supabase.from("queries").select("*", { count: "exact", head: true }).eq("status", "open"),
    ]).then(([co, cr, ex, sc, fq, qa, op]) => {
      setCounts({
        colleges: co.count || 0, courses: cr.count || 0, exams: ex.count || 0,
        scholarships: sc.count || 0, faqs: fq.count || 0, queries: qa.count || 0, openQueries: op.count || 0,
      });
    });
    loadQueries();
  }, [isAdmin]);

  const loadQueries = () => {
    supabase.from("queries").select("*").order("created_at", { ascending: false }).limit(50).then(({ data }) => {
      setQueries((data as Query[]) || []);
    });
  };

  const reply = async (id: string) => {
    const text = drafts[id]?.trim();
    if (!text || !user) return;
    const { error } = await supabase.from("queries").update({
      answer: text, answered_by: user.id, answered_at: new Date().toISOString(), status: "answered",
    }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Reply sent");
    setDrafts({ ...drafts, [id]: "" });
    loadQueries();
  };

  if (loading) return null;
  if (!user || !isAdmin) {
    return (
      <PageShell>
        <PageHeader title="Restricted" description="Admin role required to view this page." />
        <div className="py-16 text-center">
          <Link to="/" className="text-gold underline">Return home</Link>
        </div>
      </PageShell>
    );
  }

  const stats = [
    { label: "Colleges", value: counts.colleges },
    { label: "Courses", value: counts.courses },
    { label: "Exams", value: counts.exams },
    { label: "Scholarships", value: counts.scholarships },
    { label: "FAQs", value: counts.faqs },
    { label: "Open Queries", value: counts.openQueries, accent: true },
  ];

  return (
    <PageShell>
      <PageHeader eyebrow="Administration" title="Admin Dashboard" description="Content management, user queries and platform statistics." />

      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid grid-cols-2 gap-px bg-border md:grid-cols-3 lg:grid-cols-6">
            {stats.map((s) => (
              <div key={s.label} className="bg-card p-6">
                <div className={`text-[10px] font-bold uppercase tracking-widest ${s.accent ? "text-gold" : "text-muted-foreground"}`}>{s.label}</div>
                <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{s.value}</div>
              </div>
            ))}
          </div>

          <Tabs defaultValue="queries" className="mt-12">
            <TabsList className="rounded-sm border border-border bg-paper p-0">
              <TabsTrigger value="queries" className="rounded-none">Queries ({counts.openQueries} open)</TabsTrigger>
              <TabsTrigger value="content" className="rounded-none">Content</TabsTrigger>
            </TabsList>

            <TabsContent value="queries" className="mt-6 space-y-3">
              {queries.length === 0 && <div className="border border-border bg-paper p-8 text-center text-muted-foreground">No queries yet.</div>}
              {queries.map((q) => (
                <div key={q.id} className="border border-border bg-paper p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="font-semibold">{q.subject}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{q.question}</p>
                      <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        {new Date(q.created_at).toLocaleString()}
                      </div>
                    </div>
                    <span className={`rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                      q.status === "answered" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                    }`}>{q.status}</span>
                  </div>
                  {q.answer ? (
                    <div className="mt-4 border-l-2 border-gold pl-4">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-gold">Your reply</div>
                      <p className="mt-1 text-sm">{q.answer}</p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2">
                      <Textarea
                        placeholder="Write a reply..."
                        rows={3}
                        value={drafts[q.id] || ""}
                        onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })}
                        className="rounded-sm"
                      />
                      <Button onClick={() => reply(q.id)} className="official-seal rounded-sm px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-primary-foreground">
                        Send reply
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </TabsContent>

            <TabsContent value="content" className="mt-6">
              <div className="border border-border bg-paper p-8">
                <h3 className="font-serif text-xl font-semibold">Content management</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Direct CRUD for colleges, exams, scholarships, FAQs and cutoffs is best done through the Lovable Cloud database editor for now (open <strong>Cloud → Database</strong> in the editor toolbar). Inline forms can be added in the next iteration based on which tables you edit most.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { name: "Colleges", count: counts.colleges },
                    { name: "Courses", count: counts.courses },
                    { name: "Exams", count: counts.exams },
                    { name: "Scholarships", count: counts.scholarships },
                    { name: "FAQs", count: counts.faqs },
                    { name: "Cutoffs", count: "—" },
                  ].map((t) => (
                    <div key={t.name} className="border border-border bg-card p-4">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.name}</div>
                      <div className="mt-1 font-serif text-2xl font-bold tabular-nums">{t.count}</div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </PageShell>
  );
}
