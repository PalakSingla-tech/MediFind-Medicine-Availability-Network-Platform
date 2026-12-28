import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { BrandMark } from "@/components/site/SiteHeader";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="mx-auto flex h-[88px] max-w-[1240px] items-center px-5 sm:px-8 lg:px-10">
        <BrandMark />
      </header>
      <main className="flex min-h-[calc(100vh-88px)] items-center justify-center px-5 pb-20 text-center">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">Signal lost</p>
          <h1 className="mt-4 font-display text-7xl font-extrabold tracking-[-0.09em]">404</h1>
          <p className="mt-3 text-sm font-semibold text-ink/50">This page isn’t part of the network yet.</p>
          <Link to="/" className="group mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-cream">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to home
          </Link>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
