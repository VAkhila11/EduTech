import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();

  const navItems = [
    { to: "/courses", label: "Courses" },
    { to: "/exams", label: "Exams" },
    { to: "/colleges", label: "Colleges" },
    { to: "/predictor", label: "Predictor" },
    { to: "/scholarships", label: "Scholarships" },
    { to: "/faq", label: "FAQ" },
  ] as const;

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-12">
        <Link to="/" className="flex items-center gap-4">
          <div className="official-seal flex size-10 items-center justify-center rounded-sm">
            <span className="font-serif text-xl font-bold text-primary-foreground">T</span>
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold tracking-widest uppercase text-foreground">EduPath Telangana</div>
            <div className="text-[10px] font-medium tracking-wider uppercase text-gold">Higher Education Guide</div>
          </div>
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-sm font-medium text-foreground/80 hover:text-gold transition-colors"
              activeProps={{ className: "text-gold font-semibold" }}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="hidden sm:inline text-xs font-bold uppercase tracking-widest text-gold hover:underline">
                  Admin
                </Link>
              )}
              <Link to="/profile" className="hidden sm:inline text-xs font-bold uppercase tracking-widest hover:text-gold">
                Profile
              </Link>
              <Button variant="outline" size="sm" onClick={signOut} className="rounded-sm border-foreground text-xs font-bold uppercase tracking-widest">
                Sign out
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button className="official-seal rounded-sm px-5 py-2 text-xs font-bold uppercase tracking-widest text-primary-foreground hover:opacity-90">
                Student Portal
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
