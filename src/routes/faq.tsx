import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ & Helpdesk — EduPath Telangana" },
      { name: "description", content: "Searchable answers about EAMCET, NEET, scholarships, counselling and admissions. Submit your own question to verified counsellors." },
    ],
  }),
  component: FAQPage,
});

type FAQ = { id: string; question: string; answer: string; category: string | null };
type Query = { id: string; subject: string; question: string; answer: string | null; status: string; created_at: string };

function FAQPage() {
  const { user } = useAuth();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [myQueries, setMyQueries] = useState<Query[]>([]);

  useEffect(() => {
    supabase.from("faqs").select("*").order("display_order").then(({ data }) => setFaqs((data as FAQ[]) || []));
  }, []);

  const loadMyQueries = () => {
    if (!user) return;
    supabase.from("queries").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data }) => {
      setMyQueries((data as Query[]) || []);
    });
  };
  useEffect(loadMyQueries, [user]);

  const filtered = faqs.filter((f) =>
    !search || f.question.toLowerCase().includes(search.toLowerCase()) || f.answer.toLowerCase().includes(search.toLowerCase())
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { error } = await supabase.from("queries").insert({ user_id: user.id, subject, question });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Query submitted. A counsellor will respond shortly.");
    setSubject(""); setQuestion("");
    loadMyQueries();
  };

  return (
    <PageShell>
      <PageHeader eyebrow="Support Council" title="FAQ & Helpdesk" description="Searchable knowledge base + direct line to verified counsellors." />

      <section className="bg-card py-16">
        <div className="mx-auto max-w-4xl px-6 lg:px-12">
          <Input placeholder="Search questions…" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-8 rounded-sm" />

          <Accordion type="single" collapsible className="border border-border bg-paper">
            {filtered.map((f) => (
              <AccordionItem key={f.id} value={f.id} className="border-b border-border px-6 last:border-b-0">
                <AccordionTrigger className="py-5 text-left font-serif text-lg font-semibold hover:no-underline">
                  {f.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                  {f.answer}
                  {f.category && (
                    <div className="mt-3 inline-block bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">{f.category}</div>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
            {filtered.length === 0 && <div className="p-8 text-center text-muted-foreground">No results.</div>}
          </Accordion>

          <div className="mt-16 border-t border-border pt-12">
            <h2 className="font-serif text-2xl font-semibold">Didn't find your answer?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Submit a query and our counsellors will respond directly.</p>

            {!user ? (
              <Link to="/auth" className="mt-6 official-seal inline-block rounded-sm px-8 py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                Sign in to submit a query
              </Link>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4 border border-border bg-paper p-6">
                <div>
                  <Label>Subject</Label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} required className="mt-1 rounded-sm" />
                </div>
                <div>
                  <Label>Your question</Label>
                  <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} required rows={4} className="mt-1 rounded-sm" />
                </div>
                <Button type="submit" disabled={submitting} className="official-seal rounded-sm px-8 py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                  {submitting ? "Submitting..." : "Submit query"}
                </Button>
              </form>
            )}

            {user && myQueries.length > 0 && (
              <div className="mt-12">
                <h3 className="font-serif text-xl font-semibold">My Queries</h3>
                <div className="mt-4 space-y-3">
                  {myQueries.map((q) => (
                    <div key={q.id} className="border border-border bg-paper p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="font-semibold">{q.subject}</div>
                          <p className="mt-1 text-sm text-muted-foreground">{q.question}</p>
                        </div>
                        <span className={`rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                          q.status === "answered" ? "bg-green-100 text-green-800" : "bg-secondary"
                        }`}>{q.status}</span>
                      </div>
                      {q.answer && (
                        <div className="mt-4 border-l-2 border-gold pl-4">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-gold">Counsellor reply</div>
                          <p className="mt-1 text-sm">{q.answer}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
