import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <>
      <section className="bg-primary py-10 text-primary-foreground">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6 opacity-70">
            <div className="text-[10px] font-bold uppercase tracking-[0.3em]">TS Council of Higher Education</div>
            <div className="text-[10px] font-bold uppercase tracking-[0.3em]">JNTU Hyderabad</div>
            <div className="text-[10px] font-bold uppercase tracking-[0.3em]">Osmania University</div>
            <div className="text-[10px] font-bold uppercase tracking-[0.3em]">Board of Intermediate</div>
          </div>
        </div>
      </section>
      <footer className="border-t border-border bg-paper py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-3">
              <div className="size-8 official-seal rounded-sm" />
              <span className="font-serif text-lg font-bold">EduPath Telangana</span>
            </div>
            <div className="flex gap-6 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              <Link to="/courses" className="hover:text-gold">Courses</Link>
              <Link to="/exams" className="hover:text-gold">Exams</Link>
              <Link to="/colleges" className="hover:text-gold">Colleges</Link>
              <Link to="/faq" className="hover:text-gold">Help</Link>
            </div>
            <div className="text-xs text-muted-foreground">© 2025 EduPath Telangana</div>
          </div>
        </div>
      </footer>
    </>
  );
}
