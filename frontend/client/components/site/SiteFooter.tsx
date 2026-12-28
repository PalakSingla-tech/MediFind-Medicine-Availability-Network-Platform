import { BrandMark } from "@/components/site/SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink/10 px-5 py-8 sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <BrandMark />
        <div className="flex flex-wrap items-center gap-5 text-[11px] font-bold text-ink/40">
          <a href="mailto:hello@medifind.health" className="transition-colors hover:text-ink">hello@medifind.health</a>
          <a href="/admin/login" className="transition-colors hover:text-ink">Admin Console</a>
          <span>© 2025 MediFind Health</span>
        </div>
      </div>
    </footer>
  );
}
