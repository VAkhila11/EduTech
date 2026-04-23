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

function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState<Profile>({
    full_name: "", phone: "", city: "", school: "", category: null, gender: null, class_level: "", annual_family_income: null,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) nav({ to: "/auth", search: { redirect: "/profile" } });
  }, [user, authLoading, nav]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) setP({
        full_name: data.full_name, phone: data.phone, city: data.city, school: data.school,
        category: data.category as Profile["category"], gender: data.gender as Profile["gender"],
        class_level: data.class_level, annual_family_income: data.annual_family_income,
      });
    });
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(p).eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Profile saved");
  };

  if (authLoading || !user) return null;

  return (
    <PageShell>
      <PageHeader eyebrow="Student Portal" title="My Profile" description="Keep your details up-to-date for better predictor accuracy and scholarship matching." />
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-6 lg:px-12">
          <form onSubmit={save} className="space-y-6 border border-border bg-card p-8">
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
        </div>
      </section>
    </PageShell>
  );
}
