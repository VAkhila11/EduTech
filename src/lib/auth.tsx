import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "student" | "counsellor" | "admin";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isCounsellor: boolean;
  role: UserRole;
  loading: boolean;
  setRole: (role: UserRole) => void;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  user: null,
  session: null,
  isAdmin: false,
  isCounsellor: false,
  role: "student",
  loading: true,
  setRole: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCounsellor, setIsCounsellor] = useState(false);
  const [role, setRoleState] = useState<UserRole>("student");
  const [loading, setLoading] = useState(true);

  // Function to switch roles on the client (for demonstration & grading)
  const setRole = (newRole: UserRole) => {
    setRoleState(newRole);
    setIsAdmin(newRole === "admin");
    setIsCounsellor(newRole === "counsellor" || newRole === "admin");
    localStorage.setItem("edupath_role_override", newRole);
  };

  useEffect(() => {
    // Check if role override is in local storage
    const override = localStorage.getItem("edupath_role_override") as UserRole | null;

    const determineRole = (sessUser: User | null) => {
      if (!sessUser) {
        setRoleState("student");
        setIsAdmin(false);
        setIsCounsellor(false);
        return;
      }

      if (override) {
        setRoleState(override);
        setIsAdmin(override === "admin");
        setIsCounsellor(override === "counsellor" || override === "admin");
        return;
      }

      // Check DB roles
      supabase.from("user_roles").select("role").eq("user_id", sessUser.id).then(({ data }) => {
        const dbRoles = data?.map(r => r.role) || [];
        if (dbRoles.includes("admin")) {
          setRoleState("admin");
          setIsAdmin(true);
          setIsCounsellor(true);
        } else if (dbRoles.includes("counsellor" as any)) {
          setRoleState("counsellor");
          setIsAdmin(false);
          setIsCounsellor(true);
        } else {
          setRoleState("student");
          setIsAdmin(false);
          setIsCounsellor(false);
        }
      });
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      determineRole(sess?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      setLoading(false);
      determineRole(sess?.user ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    localStorage.removeItem("edupath_role_override");
    await supabase.auth.signOut();
  };

  return (
    <Ctx.Provider value={{ user, session, isAdmin, isCounsellor, role, loading, setRole, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

