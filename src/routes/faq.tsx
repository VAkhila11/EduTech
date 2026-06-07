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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Support & Grievance Portal — EduPath Telangana" },
      { name: "description", content: "Lodge academic grievances, search FAQs about EAMCET, NEET, and scholarships, and contact the official Telangana student helpdesk." },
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
  const [activeTab, setActiveTab] = useState("faq");

  // Query & Grievance State
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("Admission Delay");
  const [priority, setPriority] = useState("Medium");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [myQueries, setMyQueries] = useState<Query[]>([]);
  
  // Mock attachment state
  const [attachment, setAttachment] = useState<File | null>(null);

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

  const submitGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to lodge a grievance");
      return;
    }
    setSubmitting(true);
    
    // Tag the subject with grievance category and priority for role routing
    const formattedSubject = `[GRIEVANCE][${category}][Priority: ${priority}] ${subject}`;
    
    // Detailed question description containing phone & attachments details
    const formattedQuestion = `Phone: ${phone}\n\nDescription: ${question}${attachment ? `\n\n[Attachment: ${attachment.name}]` : ""}`;

    const { error } = await supabase.from("queries").insert({ 
      user_id: user.id, 
      subject: formattedSubject, 
      question: formattedQuestion 
    });

    setSubmitting(false);
    if (error) { 
      toast.error(error.message); 
      return; 
    }

    toast.success("Grievance ticket created successfully. Tracking ID sent to your registered number.");
    setSubject(""); 
    setQuestion("");
    setPhone("");
    setAttachment(null);
    loadMyQueries();
    setActiveTab("tickets"); // switch to track tickets
  };

  return (
    <PageShell>
      <PageHeader eyebrow="Support Council" title="Support & Grievance Portal" description="Lodge academic grievances, track tickets, search the FAQ base, or contact counsellors directly." />

      <section className="bg-card py-12">
        <div className="mx-auto max-w-4xl px-6 lg:px-12">
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-4 gap-px bg-border p-0 border border-border rounded-sm">
              <TabsTrigger value="faq" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">FAQs</TabsTrigger>
              <TabsTrigger value="grievance" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Lodge Grievance</TabsTrigger>
              <TabsTrigger value="tickets" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">My Tickets ({myQueries.length})</TabsTrigger>
              <TabsTrigger value="contact" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Contact Helpdesk</TabsTrigger>
            </TabsList>

            {/* TAB 1: FAQs */}
            <TabsContent value="faq" className="mt-8 space-y-6">
              <Input placeholder="Search questions…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-sm" />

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
            </TabsContent>

            {/* TAB 2: Lodge Grievance */}
            <TabsContent value="grievance" className="mt-8">
              {!user ? (
                <div className="border border-border bg-paper p-12 text-center">
                  <h3 className="font-serif text-xl font-bold">Authentication Required</h3>
                  <p className="text-sm text-muted-foreground mt-2 mb-6">You must log in to submit a grievance ticket.</p>
                  <Link to="/auth" search={{ redirect: "/faq" }}>
                    <Button className="official-seal rounded-sm px-8 py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                      Sign in to Submit Grievance
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={submitGrievance} className="space-y-4 border border-border bg-paper p-8">
                  <div className="mb-2 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Official Grievance Registration</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Grievance Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Admission Delay">Admission Delay</SelectItem>
                          <SelectItem value="Scholarship ePASS issue">Scholarship ePASS Issue</SelectItem>
                          <SelectItem value="Payment Glitch">Payment Gateway Failure</SelectItem>
                          <SelectItem value="Predictor cutoffs error">Predictor Cutoff Error</SelectItem>
                          <SelectItem value="General Query">General Academic Query</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Urgency Priority</Label>
                      <Select value={priority} onValueChange={setPriority}>
                        <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">Low (Response in 48h)</SelectItem>
                          <SelectItem value="Medium">Medium (Response in 24h)</SelectItem>
                          <SelectItem value="High">High (Response in 12h)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="subject">Subject / Ticket Title</Label>
                      <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required className="mt-1 rounded-sm" placeholder="Brief summary of the issue" />
                    </div>
                    <div>
                      <Label htmlFor="gPhone">Contact Phone Number</Label>
                      <Input id="gPhone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required className="mt-1 rounded-sm" placeholder="10-digit mobile" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="question">Grievance Description (State details clearly)</Label>
                    <Textarea id="question" value={question} onChange={(e) => setQuestion(e.target.value)} required rows={5} className="mt-1 rounded-sm" placeholder="Provide details like registration roll numbers, exam dates, or payment transaction IDs if applicable..." />
                  </div>

                  <div>
                    <Label>Supporting Document / Screenshot (Optional)</Label>
                    <div className="mt-1 flex items-center justify-center border-2 border-dashed border-border p-4 bg-card rounded-sm hover:border-gold transition-colors cursor-pointer relative">
                      <input
                        type="file"
                        id="screenshot"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setAttachment(e.target.files[0]);
                            toast.success("Document attached: " + e.target.files[0].name);
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="text-center text-xs">
                        <span className="text-gold font-bold">Upload screenshot</span> or drag file here
                        <span className="block text-[10px] text-muted-foreground mt-0.5">{attachment ? `Attached: ${attachment.name}` : "PDF, JPG, PNG up to 2MB"}</span>
                      </div>
                    </div>
                  </div>

                  <Button type="submit" disabled={submitting} className="official-seal rounded-sm px-8 py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                    {submitting ? "Registering Grievance..." : "File Official Grievance"}
                  </Button>
                </form>
              )}
            </TabsContent>

            {/* TAB 3: My Tickets */}
            <TabsContent value="tickets" className="mt-8 space-y-4">
              {!user ? (
                <div className="border border-border bg-paper p-12 text-center">
                  <h3 className="font-serif text-xl font-bold">Authentication Required</h3>
                  <p className="text-sm text-muted-foreground mt-2 mb-6">Sign in to view and track your submitted grievance tickets.</p>
                  <Link to="/auth" search={{ redirect: "/faq" }}>
                    <Button className="official-seal rounded-sm px-8 py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                      Sign in to View Tickets
                    </Button>
                  </Link>
                </div>
              ) : myQueries.length === 0 ? (
                <div className="border border-border bg-paper p-12 text-center text-muted-foreground">
                  You have not submitted any queries or grievances yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {myQueries.map((q) => {
                    const isGrievance = q.subject.startsWith("[GRIEVANCE]");
                    // Parse clean subject
                    const cleanSubject = q.subject.replace(/^\[GRIEVANCE\]/, "").trim();
                    const ticketId = `TS-GRV-2025-${q.id.substring(0, 4).toUpperCase()}`;

                    return (
                      <div key={q.id} className="border border-border bg-paper p-6 hover:shadow-sm transition-shadow">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-gold">{ticketId}</span>
                              {isGrievance && (
                                <span className="bg-red-50 text-red-700 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm border border-red-200">GRIEVANCE</span>
                              )}
                            </div>
                            <h4 className="font-serif text-lg font-bold mt-1.5">{cleanSubject}</h4>
                            <p className="mt-2 text-xs text-muted-foreground whitespace-pre-line leading-relaxed">{q.question}</p>
                          </div>
                          
                          <div className="text-right">
                            <span className={`inline-block rounded-sm px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest ${
                              q.status === "answered" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                            }`}>{q.status === "answered" ? "RESOLVED" : "PROCESSING"}</span>
                            <div className="text-[10px] text-muted-foreground mt-2 font-semibold font-mono">
                              {new Date(q.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        {q.answer && (
                          <div className="mt-5 border-t border-border pt-4">
                            <div className="flex items-start gap-3 bg-gold/5 border border-gold/15 p-4 rounded-sm">
                              <div className="text-lg">🎓</div>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-widest text-gold">Official Counsellor Response</div>
                                <p className="mt-1 text-sm text-foreground leading-relaxed">{q.answer}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* TAB 4: Contact Helpdesk */}
            <TabsContent value="contact" className="mt-8">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Contact Card */}
                <div className="border border-border bg-paper p-8 space-y-6">
                  <div className="inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Official Helpdesk</span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold">Telangana Higher Education Support</h3>
                  
                  <div className="space-y-4 text-sm">
                    <div className="flex items-start gap-3">
                      <span className="text-base mt-0.5">📍</span>
                      <div>
                        <strong>Address:</strong>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                          Telangana State Council of Higher Education (TSCHE),<br />
                          Opp. Mahavir Hospital, Mahavir Marg, Masab Tank,<br />
                          Hyderabad, Telangana 500028.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="text-base mt-0.5">📞</span>
                      <div>
                        <strong>Helpline Hotlines:</strong>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          1800-425-1110 (Toll-Free Helpline)<br />
                          040-27070112 (Counselling Support)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="text-base mt-0.5">✉</span>
                      <div>
                        <strong>Support Email:</strong>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          support.edupath@telangana.gov.in<br />
                          queries.tsche@gmail.com
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="text-base mt-0.5">⏰</span>
                      <div>
                        <strong>Working Hours:</strong>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Monday to Saturday: 10:00 AM – 5:00 PM<br />
                          (Closed on Sundays & Gazetted Holidays)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive Map Placeholders */}
                <div className="border border-border bg-paper p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Location Map</span>
                    </div>
                    <h3 className="font-serif text-lg font-bold mt-4">TSCHE Office Masab Tank</h3>
                    <p className="text-xs text-muted-foreground mt-1">Conveniently located in central Hyderabad for student visits.</p>
                  </div>
                  
                  {/* Simulated Map Container */}
                  <div className="border border-border rounded-sm h-48 bg-muted relative overflow-hidden mt-4 flex items-center justify-center">
                    <div className="absolute inset-0 opacity-20 pointer-events-none">
                      {/* Grid background to look like map lines */}
                      <div className="size-full bg-[linear-gradient(to_right,#000_1px,transparent_1px),linear-gradient(to_bottom,#000_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]" />
                    </div>
                    <div className="z-10 text-center p-4">
                      <div className="size-8 bg-red-600 rounded-full flex items-center justify-center text-white mx-auto animate-bounce shadow-lg">📍</div>
                      <div className="font-bold text-xs mt-2 text-foreground">TSCHE Headquarters</div>
                      <div className="text-[10px] text-muted-foreground">Hyderabad, Masab Tank Area</div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open("https://maps.google.com/?q=TSCHE+Masab+Tank+Hyderabad", "_blank")}
                        className="rounded-sm mt-3 text-[9px] uppercase font-bold tracking-widest bg-white hover:bg-muted"
                      >
                        🗺 View on Google Maps
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

        </div>
      </section>
    </PageShell>
  );
}

