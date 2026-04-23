import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in — EduPath Telangana" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const search = useSearch({ from: "/auth" });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) nav({ to: search.redirect || "/profile" });
  }, [user, nav, search.redirect]);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/profile`,
            data: { full_name: fullName },
          },
        });
        if (error) throw error;
        toast.success("Account created. You're signed in!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <div className="official-seal flex size-10 items-center justify-center rounded-sm">
            <span className="font-serif text-xl font-bold text-primary-foreground">T</span>
          </div>
          <span className="font-serif text-xl font-bold">EduPath Telangana</span>
        </Link>

        <div className="border border-border bg-card p-8 shadow-sm">
          <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
              {mode === "signin" ? "Student Portal Access" : "New Registration"}
            </span>
          </div>
          <h1 className="font-serif text-2xl font-semibold">
            {mode === "signin" ? "Sign in to continue" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "signin" ? "Access your profile, queries and scholarship matches." : "Join thousands of Telangana students."}
          </p>

          <form onSubmit={handle} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div>
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 rounded-sm" />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 rounded-sm" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 rounded-sm" />
            </div>
            <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
              {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="mt-6 block w-full text-center text-xs font-bold uppercase tracking-widest text-gold hover:underline"
          >
            {mode === "signin" ? "New here? Create an account" : "Already registered? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
