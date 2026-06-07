import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type UserRole } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Faculty Portal — EduPath Telangana" }] }),
  component: AdminPage,
});

type Query = {
  id: string; user_id: string; subject: string; question: string; answer: string | null;
  status: string; created_at: string;
};

type PaymentLog = {
  email: string;
  txnId: string;
  amount: number;
  date: string;
  method: string;
};

function AdminPage() {
  const { user, isAdmin, isCounsellor, role, setRole, loading } = useAuth();
  const nav = useNavigate();
  const [counts, setCounts] = useState({ colleges: 0, courses: 0, exams: 0, scholarships: 0, faqs: 0, queries: 0, openQueries: 0 });
  const [queries, setQueries] = useState<Query[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // Simulated data state
  const [transactions, setTransactions] = useState<PaymentLog[]>([]);
  const [mockUsers, setMockUsers] = useState([
    { id: "1", name: "K. Venkat Rao", email: "venkat@gmail.com", role: "student" },
    { id: "2", name: "Dr. Anitha Reddy", email: "anitha.reddy@edupath.ts", role: "counsellor" },
    { id: "3", name: "Rajesh Kumar", email: "rajesh.admin@telangana.gov.in", role: "admin" },
    { id: "4", name: "Vadla Akhila", email: "akhila@gmail.com", role: "student" }
  ]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      nav({ to: "/auth", search: { redirect: "/admin" } });
    } else if (!isCounsellor && !isAdmin) {
      toast.error("Faculty or Admin access required");
      nav({ to: "/profile" });
    }
  }, [user, isAdmin, isCounsellor, loading, nav]);

  useEffect(() => {
    if (!isCounsellor && !isAdmin) return;
    
    // DB stats counts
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
    loadTransactions();
  }, [isCounsellor, isAdmin]);

  const loadQueries = () => {
    supabase.from("queries").select("*").order("created_at", { ascending: false }).limit(50).then(({ data }) => {
      setQueries((data as Query[]) || []);
    });
  };

  // Scrapes local storage to gather premium payments done during the session
  const loadTransactions = () => {
    const list: PaymentLog[] = [
      { email: "akhila@gmail.com", txnId: "PAY-TXN84092B", amount: 499, date: "07/06/2026", method: "UPI" },
      { email: "venkat@gmail.com", txnId: "PAY-TXN20938C", amount: 499, date: "06/06/2026", method: "CARD" },
      { email: "srinivas@gmail.com", txnId: "PAY-TXN58390A", amount: 499, date: "05/06/2026", method: "NETBANK" }
    ];

    // Gather dynamic payments from local storage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("premium_txn_")) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const data = JSON.parse(raw);
            const uid = key.replace("premium_txn_", "");
            const userEmail = uid === user?.id ? (user?.email || "Current User") : `${uid.substring(0,6)}@edupath.ts`;
            list.unshift({
              email: userEmail,
              txnId: data.txnId,
              amount: data.amount,
              date: data.date,
              method: data.method
            });
          }
        } catch (e) {}
      }
    }
    setTransactions(list);
  };

  const reply = async (id: string) => {
    const text = drafts[id]?.trim();
    if (!text || !user) return;
    const { error } = await supabase.from("queries").update({
      answer: text, answered_by: user.id, answered_at: new Date().toISOString(), status: "answered",
    }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Reply sent successfully");
    setDrafts({ ...drafts, [id]: "" });
    loadQueries();
  };

  const changeUserRole = (userId: string, newRole: string) => {
    setMockUsers(mockUsers.map(u => u.id === userId ? { ...u, role: newRole } : u));
    toast.success(`Role updated to ${newRole.toUpperCase()} successfully`);
  };

  if (loading) return null;
  if (!user || (!isAdmin && !isCounsellor)) {
    return (
      <PageShell>
        <PageHeader title="Restricted" description="Faculty credentials are required to view this dashboard." />
        <div className="py-16 text-center">
          <Link to="/" className="text-gold underline">Return home</Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader 
        eyebrow={role === "admin" ? "Administration Portal" : "Counsellor Hub"} 
        title={role === "admin" ? "Admin Dashboard" : "Counsellor Dashboard"} 
        description={`Logged in as: ${role.toUpperCase()} • Manage support tickets, verify analytics and view platform metrics.`} 
      />

      <section className="bg-card py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          
          {/* Quick Metrics grid */}
          <div className="grid grid-cols-2 gap-px bg-border md:grid-cols-4 lg:grid-cols-6 mb-8">
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Colleges</div>
              <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{counts.colleges}</div>
            </div>
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Exams</div>
              <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{counts.exams}</div>
            </div>
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Scholarships</div>
              <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{counts.scholarships}</div>
            </div>
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-gold font-semibold">Active Grievances</div>
              <div className="mt-2 font-serif text-3xl font-bold tabular-nums text-gold">{counts.openQueries}</div>
            </div>
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Premium Students</div>
              <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{transactions.length}</div>
            </div>
            <div className="bg-card p-6">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Active Role</div>
              <div className="mt-2 text-xs font-bold uppercase tracking-widest text-gold bg-gold/10 px-2 py-1 inline-block rounded-sm">{role}</div>
            </div>
          </div>

          <Tabs defaultValue="queries" className="mt-8">
            <TabsList className="rounded-sm border border-border bg-paper p-0 flex flex-wrap gap-px md:inline-flex">
              <TabsTrigger value="queries" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Tickets & Grievances ({counts.openQueries})</TabsTrigger>
              <TabsTrigger value="analytics" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Predictor Analytics</TabsTrigger>
              {role === "admin" && (
                <>
                  <TabsTrigger value="content" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Content Admin</TabsTrigger>
                  <TabsTrigger value="transactions" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Transaction Logs</TabsTrigger>
                  <TabsTrigger value="roles" className="rounded-none py-3 text-xs font-bold uppercase tracking-wider">Manage Roles</TabsTrigger>
                </>
              )}
            </TabsList>

            {/* TAB 1: Queries & Grievances */}
            <TabsContent value="queries" className="mt-6 space-y-4">
              {queries.length === 0 && <div className="border border-border bg-paper p-8 text-center text-muted-foreground">No active grievances or tickets.</div>}
              {queries.map((q) => {
                const isGrievance = q.subject.startsWith("[GRIEVANCE]");
                const cleanSubject = q.subject.replace(/^\[GRIEVANCE\]/, "").trim();
                const ticketId = `TS-GRV-2025-${q.id.substring(0,4).toUpperCase()}`;

                return (
                  <div key={q.id} className="border border-border bg-paper p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-gold font-bold">{ticketId}</span>
                          {isGrievance && (
                            <span className="bg-red-50 text-red-700 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm border border-red-200">GRIEVANCE</span>
                          )}
                        </div>
                        <h4 className="font-serif text-lg font-bold mt-1.5">{cleanSubject}</h4>
                        <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line leading-relaxed">{q.question}</p>
                        <div className="mt-3 text-[10px] font-mono font-bold text-muted-foreground">
                          SUBMITTED: {new Date(q.created_at).toLocaleString()}
                        </div>
                      </div>
                      <span className={`rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                        q.status === "answered" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                      }`}>{q.status === "answered" ? "RESOLVED" : "OPEN"}</span>
                    </div>

                    {q.answer ? (
                      <div className="mt-5 border-l-2 border-gold pl-4 bg-gold/5 p-3 rounded-r-sm">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-gold">Faculty Response</div>
                        <p className="mt-1 text-sm">{q.answer}</p>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-2.5">
                        <Textarea
                          placeholder="Write counselor response or grievance resolution details..."
                          rows={3}
                          value={drafts[q.id] || ""}
                          onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })}
                          className="rounded-sm"
                        />
                        <Button onClick={() => reply(q.id)} className="official-seal rounded-sm px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-primary-foreground">
                          Send Response / Resolve Ticket
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </TabsContent>

            {/* TAB 2: Predictor Analytics */}
            <TabsContent value="analytics" className="mt-6">
              <div className="border border-border bg-paper p-8">
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Search Demand Analytics</span>
                </div>
                <h3 className="font-serif text-xl font-bold">Predictor District Queries (TS EAMCET / NEET)</h3>
                <p className="text-xs text-muted-foreground mt-1">Real-time statistics displaying the density of college predictions across Telangana districts.</p>

                {/* Simulated Bar Chart */}
                <div className="mt-8 space-y-4 max-w-xl">
                  {[
                    { district: "Hyderabad Region", count: 1420, percentage: 100 },
                    { district: "Rangareddy", count: 1100, percentage: 77 },
                    { district: "Warangal Urban", count: 840, percentage: 59 },
                    { district: "Nalgonda", count: 560, percentage: 39 },
                    { district: "Karimnagar", count: 480, percentage: 33 },
                    { district: "Medchal-Malkajgiri", count: 320, percentage: 22 }
                  ].map((item) => (
                    <div key={item.district} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>📍 {item.district}</span>
                        <span className="font-mono">{item.count.toLocaleString()} searches</span>
                      </div>
                      <div className="w-full bg-secondary h-4 border border-border rounded-xs overflow-hidden">
                        <div 
                          className="bg-gold h-full transition-all duration-500" 
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 md:grid-cols-2 mt-12 pt-8 border-t border-border">
                  <div>
                    <h4 className="font-serif text-lg font-bold">Branch Preference Demand</h4>
                    <div className="mt-4 space-y-2 text-xs">
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>CSE (Computer Science)</span>
                        <span className="font-bold">65%</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>MBBS</span>
                        <span className="font-bold">20%</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>ECE (Electronics)</span>
                        <span className="font-bold">15%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-serif text-lg font-bold">Demographics Split</h4>
                    <div className="mt-4 space-y-2 text-xs">
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>OC / Open Category</span>
                        <span className="font-bold">42%</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>BC (Backward Classes)</span>
                        <span className="font-bold">38%</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-1">
                        <span>SC / ST / EWS</span>
                        <span className="font-bold">20%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 3: Content Admin (Admin Only) */}
            <TabsContent value="content" className="mt-6">
              <div className="border border-border bg-paper p-8">
                <h3 className="font-serif text-xl font-semibold">Database Schema Administration</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  CRUD actions for colleges, cutoffs, and scholarships. Click quick actions or edit inline.
                </p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { name: "Colleges Database", count: counts.colleges, action: "Add College" },
                    { name: "Courses Catalogue", count: counts.courses, action: "Add Course" },
                    { name: "Exams Portal", count: counts.exams, action: "Modify Schedule" },
                    { name: "Scholarships Table", count: counts.scholarships, action: "Post Grant" },
                    { name: "Knowledge base FAQs", count: counts.faqs, action: "Insert FAQ" }
                  ].map((t) => (
                    <div key={t.name} className="border border-border bg-card p-5 flex flex-col justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.name}</div>
                        <div className="mt-2 font-serif text-3xl font-bold tabular-nums">{t.count}</div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toast.success(`Simulated action: ${t.action}`)}
                        className="rounded-sm mt-4 text-[9px] uppercase font-bold tracking-widest"
                      >
                        {t.action}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* TAB 4: Transaction Logs (Admin Only) */}
            <TabsContent value="transactions" className="mt-6">
              <div className="border border-border bg-paper p-8">
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Revenue Audit Ledger</span>
                </div>
                <h3 className="font-serif text-xl font-bold">Premium Payments Ledger</h3>
                <p className="text-xs text-muted-foreground mt-1">Audit log of all student registrations containing upgrade invoices.</p>

                <div className="mt-6 overflow-x-auto border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-secondary font-bold uppercase tracking-wider text-muted-foreground text-[10px] border-b border-border">
                      <tr>
                        <th className="p-4">Student Email</th>
                        <th className="p-4">Transaction ID</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Method</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-medium">
                      {transactions.map((t) => (
                        <tr key={t.txnId} className="hover:bg-card">
                          <td className="p-4 font-semibold">{t.email}</td>
                          <td className="p-4 font-mono text-muted-foreground">{t.txnId}</td>
                          <td className="p-4">{t.date}</td>
                          <td className="p-4 text-[10px] font-bold">{t.method}</td>
                          <td className="p-4 font-mono font-bold">₹{t.amount}.00</td>
                          <td className="p-4">
                            <span className="bg-green-50 text-green-700 font-bold px-2 py-0.5 rounded-sm border border-green-200 text-[10px]">PAID</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>

            {/* TAB 5: Manage Roles (Admin Only) */}
            <TabsContent value="roles" className="mt-6">
              <div className="border border-border bg-paper p-8">
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Role Management</span>
                </div>
                <h3 className="font-serif text-xl font-bold">Faculty & Student Accounts</h3>
                <p className="text-xs text-muted-foreground mt-1">Change and promote user logins dynamically to manage platform access.</p>

                <div className="mt-6 space-y-3 max-w-2xl">
                  {mockUsers.map((item) => (
                    <div key={item.id} className="border border-border bg-card p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-sm">{item.name}</div>
                        <div className="text-xs text-muted-foreground">{item.email}</div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground uppercase font-bold">Role:</span>
                        <Select 
                          value={item.role} 
                          onValueChange={(val) => changeUserRole(item.id, val)}
                        >
                          <SelectTrigger className="w-32 rounded-sm text-xs py-1"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="counsellor">Counsellor</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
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

