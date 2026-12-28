import { ArrowUpRight, Menu, X, LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getCurrentUser, type AppUser } from "@/lib/user-auth";

const navItems = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "For pharmacies", href: "/for-pharmacies" },
];

export function BrandMark() {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="MediFind home">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-[12px] bg-lime text-ink shadow-[0_6px_20px_rgba(212,244,60,0.24)] transition-transform duration-300 group-hover:rotate-6">
        <span className="absolute h-[3px] w-4 rounded-full bg-ink" />
        <span className="absolute h-4 w-[3px] rounded-full bg-ink" />
      </span>
      <span className="font-display text-[1.1rem] font-extrabold tracking-[-0.06em] text-ink">
        MediFind<span className="text-brand">.</span>
      </span>
    </Link>
  );
}

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentUser, setLocalCurrentUser] = useState<AppUser | null>(null);
  const location = useLocation();
  const isAuth = location.pathname === "/auth";

  useEffect(() => {
    setLocalCurrentUser(getCurrentUser());
  }, [location.pathname]);

  return (
    <header className={`relative z-30 ${isAuth ? "bg-cream" : "bg-cream/90"}`}>
      <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8 lg:h-[88px] lg:px-10">
        <BrandMark />
        <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="text-[13px] font-bold tracking-[-0.01em] text-ink/60 transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
          <span className="h-4 w-px bg-ink/10" />

          {currentUser ? (
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[12px] font-extrabold text-cream transition-transform hover:-translate-y-0.5"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-lime" />
              My Dashboard
            </Link>
          ) : (
            <Link
              to="/auth"
              className="group inline-flex items-center gap-2 text-[13px] font-extrabold text-ink transition-colors hover:text-brand"
            >
              Sign in
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        </nav>
        <button
          type="button"
          className="rounded-full p-2 text-ink md:hidden"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {menuOpen && (
        <div className="absolute inset-x-4 top-[68px] rounded-[22px] border border-ink/10 bg-cream p-3 shadow-[0_18px_50px_rgba(16,35,31,0.14)] md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-[14px] px-4 py-3 text-sm font-bold text-ink/70 hover:bg-ink/5 hover:text-ink"
              >
                {item.label}
              </Link>
            ))}

            {currentUser ? (
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="mt-1 flex items-center justify-center gap-2 rounded-[14px] bg-ink px-4 py-3 text-center text-sm font-extrabold text-cream"
              >
                <LayoutDashboard className="h-4 w-4 text-lime" />
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMenuOpen(false)}
                className="mt-1 rounded-[14px] bg-ink px-4 py-3 text-center text-sm font-extrabold text-cream"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
