import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My Profile — EduPath Telangana" }] }),
  component: ProfilePage,
});

const CATEGORIES = ["OC", "BC_A", "BC_B", "BC_C", "BC_D", "BC_E", "SC", "ST", "EWS"] as const;
const GENDERS = ["male", "female", "other"] as const;

type Profile = {
  full_name: string | null;
  phone: string | null;
  city: string | null;
  school: string | null;
  category: typeof CATEGORIES[number] | null;
  gender: typeof GENDERS[number] | null;
  class_level: string | null;
  annual_family_income: number | null;
};

type PaymentReceipt = {
  txnId: string;
  amount: number;
  date: string;
  method: string;
};

function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState<Profile>({
    full_name: "", phone: "", city: "", school: "", category: null, gender: null, class_level: "", annual_family_income: null,
  });
  const [saving, setSaving] = useState(false);

  // Premium / Payment state
  const [isPremium, setIsPremium] = useState(false);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const [cardNo, setCardNo] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [upiId, setUpiId] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) nav({ to: "/auth", search: { redirect: "/profile" } });
  }, [user, authLoading, nav]);

  useEffect(() => {
    if (!user) return;
    
    // Load profile
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setP({
          full_name: data.full_name, phone: data.phone, city: data.city, school: data.school,
          category: data.category as Profile["category"], gender: data.gender as Profile["gender"],
          class_level: data.class_level, annual_family_income: data.annual_family_income,
        });

        // If preferred_courses contains PREMIUM_UNLOCKED, they are premium
        const premiumCourses = data.preferred_courses || [];
        if (premiumCourses.includes("PREMIUM_UNLOCKED")) {
          setIsPremium(true);
        }
      }
    });

    // Check localStorage for premium status
    const localPaid = localStorage.getItem(`premium_${user.id}`) === "paid";
    if (localPaid) {
      setIsPremium(true);
      const localRec = localStorage.getItem(`premium_txn_${user.id}`);
      if (localRec) {
        try {
          setReceipt(JSON.parse(localRec));
        } catch (e) {
          // fallback receipt
        }
      }
    }
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(p).eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Profile saved");
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPaying(true);
    setTimeout(async () => {
      setPaying(false);
      setShowPaymentModal(false);
      setIsPremium(true);
      toast.success("Payment of ₹499 successful! Premium tier active.");
      
      const newReceipt = {
        txnId: "PAY-" + Math.random().toString(36).substring(2, 11).toUpperCase(),
        amount: 499,
        date: new Date().toLocaleDateString(),
        method: paymentMethod.toUpperCase(),
      };
      setReceipt(newReceipt);

      localStorage.setItem(`premium_${user.id}`, "paid");
      localStorage.setItem(`premium_txn_${user.id}`, JSON.stringify(newReceipt));

      // Save in profile preferred_courses
      await supabase.from("profiles").update({
        preferred_courses: ["PREMIUM_UNLOCKED"],
      }).eq("user_id", user.id);
    }, 2000);
  };

  if (authLoading || !user) return null;

  return (
    <PageShell>
      <PageHeader eyebrow="Student Portal" title="My Profile" description="Keep your details up-to-date for better predictor accuracy and scholarship matching." />
      
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-12">
            
            {/* Column 1: Profile Form (left, 8 cols) */}
            <div className="lg:col-span-8">
              <form onSubmit={save} className="space-y-6 border border-border bg-card p-8">
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Academic Profile</span>
                </div>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div><Label>Full name</Label><Input value={p.full_name ?? ""} onChange={(e) => setP({ ...p, full_name: e.target.value })} className="mt-1 rounded-sm" /></div>
                  <div><Label>Phone</Label><Input value={p.phone ?? ""} onChange={(e) => setP({ ...p, phone: e.target.value })} className="mt-1 rounded-sm" /></div>
                  <div><Label>City</Label><Input value={p.city ?? ""} onChange={(e) => setP({ ...p, city: e.target.value })} className="mt-1 rounded-sm" /></div>
                  <div><Label>School / College</Label><Input value={p.school ?? ""} onChange={(e) => setP({ ...p, school: e.target.value })} className="mt-1 rounded-sm" /></div>
                  <div>
                    <Label>Category</Label>
                    <Select value={p.category ?? ""} onValueChange={(v) => setP({ ...p, category: v as Profile["category"] })}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c.replace("_", "-")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Gender</Label>
                    <Select value={p.gender ?? ""} onValueChange={(v) => setP({ ...p, gender: v as Profile["gender"] })}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue placeholder="Select gender" /></SelectTrigger>
                      <SelectContent>{GENDERS.map((g) => <SelectItem key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Class level</Label>
                    <Select value={p.class_level ?? ""} onValueChange={(v) => setP({ ...p, class_level: v })}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue placeholder="Class" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="class_10">Class 10</SelectItem>
                        <SelectItem value="class_11">Class 11</SelectItem>
                        <SelectItem value="class_12">Class 12</SelectItem>
                        <SelectItem value="passed">Passed Class 12</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Annual family income (₹)</Label>
                    <Input type="number" value={p.annual_family_income ?? ""} onChange={(e) => setP({ ...p, annual_family_income: e.target.value ? Number(e.target.value) : null })} className="mt-1 rounded-sm" />
                  </div>
                </div>
                <Button type="submit" disabled={saving} className="official-seal rounded-sm px-8 py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                  {saving ? "Saving..." : "Save profile"}
                </Button>
              </form>

              {/* Student Academic Dashboard & Alerts */}
              <div className="mt-8 border border-border bg-card p-8 space-y-6">
                <div className="inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Student Portal Analytics</span>
                </div>
                <h3 className="font-serif text-2xl font-bold">My Academic Dashboard</h3>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-border bg-paper p-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">College Predictor Matches</div>
                    <div className="mt-2 text-2xl font-serif font-bold text-foreground">12 Institutions</div>
                    <p className="text-xs text-muted-foreground mt-1 leading-normal">
                      Based on category <strong>{p.category || "OC"}</strong> and <strong>{p.gender || "male"}</strong> quotas.
                    </p>
                  </div>

                  <div className="border border-border bg-paper p-4">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Eligible Scholarships</div>
                    <div className="mt-2 text-2xl font-serif font-bold text-foreground">
                      {p.annual_family_income && p.annual_family_income <= 200000 ? "4 Active Grants" : "2 Active Grants"}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-normal">
                      {p.annual_family_income ? `Matched for family income of ₹${p.annual_family_income.toLocaleString()}.` : "Save your income to view matching grants."}
                    </p>
                  </div>
                </div>

                <div className="border border-border bg-paper p-5">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-gold mb-3">🔔 Upcoming Deadlines & Counselling Alerts</div>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <div>
                        <span className="font-semibold block">TS EAMCET 2025 Counselling Registration</span>
                        <span className="text-muted-foreground text-[10px]">Official TSCHE portal</span>
                      </div>
                      <span className="bg-red-50 text-red-700 font-bold px-2 py-0.5 rounded-sm border border-red-200">18 DAYS LEFT (JULY 15)</span>
                    </div>

                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <div>
                        <span className="font-semibold block">PM YASASVI Scholarship Application</span>
                        <span className="text-muted-foreground text-[10px]">National Scholarship Portal</span>
                      </div>
                      <span className="bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-sm border border-amber-200">64 DAYS LEFT (AUG 31)</span>
                    </div>

                    {p.gender === "female" && (
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <div>
                          <span className="font-semibold block">Pragati AICTE Scholarship for Girls</span>
                          <span className="text-muted-foreground text-[10px]">Technical education degree grant</span>
                        </div>
                        <span className="bg-blue-50 text-blue-800 font-bold px-2 py-0.5 rounded-sm border border-blue-200">115 DAYS LEFT (OCT 31)</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pb-1">
                      <div>
                        <span className="font-semibold block">TS ePASS Post-Matric Fee Reimbursement</span>
                        <span className="text-muted-foreground text-[10px]">Telangana Welfare Dept</span>
                      </div>
                      <span className="text-muted-foreground font-semibold">OPENS SEPT 2025</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 2: Subscription & Invoice (right, 4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Premium Status Card */}
              <div className="border border-border bg-card p-6 shadow-sm relative overflow-hidden">
                {isPremium && (
                  <div className="absolute top-0 right-0 bg-gold text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-sm">
                    Premium Active
                  </div>
                )}
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Membership Status</span>
                </div>
                
                {isPremium ? (
                  <div>
                    <h3 className="font-serif text-xl font-bold flex items-center gap-2">
                      <span>🎓</span> Premium Scholar
                    </h3>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      You have full access to the College Predictor 3-year cutoff algorithm, expert helpdesk prioritisation, and counselor direct line.
                    </p>
                    
                    {/* Invoice Receipt Detail */}
                    {receipt ? (
                      <div className="mt-6 border-t border-border pt-4 space-y-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Receipt & Invoice</div>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-muted-foreground font-normal">Transaction ID:</span>
                          <span className="font-mono">{receipt.txnId}</span>
                        </div>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-muted-foreground font-normal">Paid On:</span>
                          <span>{receipt.date}</span>
                        </div>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-muted-foreground font-normal">Amount:</span>
                          <span>₹{receipt.amount}.00</span>
                        </div>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-muted-foreground font-normal">Payment Mode:</span>
                          <span>{receipt.method}</span>
                        </div>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-muted-foreground font-normal">Status:</span>
                          <span className="text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded-sm">SUCCESSFUL</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toast.success("Receipt downloaded (simulated)")}
                          className="w-full rounded-sm text-xs font-bold uppercase tracking-widest mt-2"
                        >
                          📥 Download Receipt (PDF)
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-4 text-xs font-semibold text-green-700 bg-green-50 p-2.5 rounded-sm text-center">
                        ✓ Premium features unlocked via signup registration.
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <h3 className="font-serif text-xl font-bold">Standard Scholar</h3>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      Upgrade to unlock advanced cutoffs, category analysis, and direct counselor support.
                    </p>
                    <div className="mt-6">
                      <div className="text-xs text-muted-foreground mb-1">ONE-TIME FEE</div>
                      <div className="font-serif text-3xl font-bold text-foreground">₹499</div>
                      <Button
                        onClick={() => setShowPaymentModal(true)}
                        className="official-seal w-full rounded-sm py-4 text-xs font-bold uppercase tracking-widest text-primary-foreground mt-4"
                      >
                        ⚡ Upgrade to Premium
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Support Links */}
              <div className="border border-border bg-card p-6 shadow-sm">
                <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Student Quick Links</span>
                </div>
                <div className="space-y-2.5 text-sm">
                  <a href="/predictor" className="block font-semibold hover:text-gold transition-colors">→ Go to College Predictor</a>
                  <a href="/faq" className="block font-semibold hover:text-gold transition-colors">→ Support & Helpdesk Portal</a>
                  <a href="/scholarships" className="block font-semibold hover:text-gold transition-colors">→ View Scholarship Matches</a>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* RAZORPAY PAYMENT CHECKOUT MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="bg-[#1c2e4a] text-white p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 size-8 flex items-center justify-center rounded-sm font-bold text-sm">RP</div>
                <div>
                  <h3 className="font-sans font-bold text-sm leading-tight text-white">Razorpay Secure Checkout</h3>
                  <p className="text-[10px] text-blue-300 font-semibold tracking-wider uppercase">EduPath Telangana Premium</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-blue-300 font-semibold">AMOUNT DUE</div>
                <div className="font-mono text-lg font-bold text-white">₹499.00</div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Payment Methods tabs */}
              <div className="grid grid-cols-3 gap-2 border-b border-border pb-4 mb-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("upi")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "upi" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  ⚡ UPI / QR
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "card" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  💳 Card
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("netbanking")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "netbanking" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  🏛 Netbank
                </button>
              </div>

              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                {paymentMethod === "upi" && (
                  <div className="space-y-4 text-center">
                    <div className="bg-muted p-4 border border-dashed border-border rounded-sm inline-block mx-auto">
                      {/* Simulated QR Code */}
                      <div className="size-32 bg-white border border-border mx-auto flex items-center justify-center p-2 relative">
                        <div className="grid grid-cols-6 grid-rows-6 size-full gap-0.5 opacity-80">
                          {Array.from({ length: 36 }).map((_, i) => (
                            <div key={i} className={`rounded-xs ${
                              (i % 3 === 0 || i % 7 === 0 || i < 6 || i % 6 === 0 || i > 30) ? "bg-black" : "bg-transparent"
                            }`} />
                          ))}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="bg-white px-2 py-1 border border-border text-[9px] font-bold text-blue-600 uppercase shadow-md">SCAN ME</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground block mt-2">Scan QR code using any UPI App (GPay, PhonePe, Bhim)</span>
                    </div>

                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-border"></div>
                      <span className="flex-shrink mx-4 text-muted-foreground text-[10px] uppercase font-bold tracking-widest">or pay via UPI ID</span>
                      <div className="flex-grow border-t border-border"></div>
                    </div>

                    <div>
                      <Input
                        type="text"
                        placeholder="e.g. user@okhdfcbank"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="rounded-sm text-center font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] font-bold uppercase tracking-widest">Card Number</Label>
                      <Input
                        type="text"
                        maxLength={19}
                        value={cardNo}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                          setCardNo(v);
                        }}
                        placeholder="4111 2222 3333 4444"
                        required
                        className="mt-1 rounded-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[10px] font-bold uppercase tracking-widest">Expiry Date</Label>
                        <Input
                          type="text"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => {
                            let v = e.target.value.replace(/\//g, '');
                            if (v.length > 2) v = v.substring(0,2) + "/" + v.substring(2);
                            setCardExpiry(v);
                          }}
                          placeholder="MM/YY"
                          required
                          className="mt-1 rounded-sm font-mono"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px] font-bold uppercase tracking-widest">CVV</Label>
                        <Input
                          type="password"
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="•••"
                          required
                          className="mt-1 rounded-sm font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === "netbanking" && (
                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase tracking-widest">Select Popular Bank</Label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      {["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Bank", "Punjab National Bank"].map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => toast.info(`Selected ${bank}`)}
                          className="p-3 border border-border rounded-sm text-left text-xs font-semibold hover:border-blue-500 hover:bg-blue-50 transition-colors"
                        >
                          🏛 {bank}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={paying}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-md py-6 text-xs font-bold uppercase tracking-widest"
                >
                  {paying ? "Processing Securely..." : `Pay ₹499.00 Now`}
                </Button>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="bg-muted p-4 border-t border-border text-center text-[10px] text-muted-foreground flex justify-center items-center gap-1.5 font-semibold">
              <span>🔒 PCI-DSS Compliant</span>
              <span>•</span>
              <span>256-bit SSL Encryption</span>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}

