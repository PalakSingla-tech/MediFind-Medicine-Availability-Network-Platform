import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  PhoneCall,
  Settings,
  Star,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/site/SiteHeader";
import type { PharmacyOwner, RegisteredPharmacy } from "@/lib/pharmacy-storage";

export type TabKey =
  | "overview"
  | "pharmacies"
  | "inventory"
  | "emergency"
  | "analytics"
  | "reviews"
  | "settings";

interface DashboardSidebarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  owner: PharmacyOwner | null;
  pharmacies: RegisteredPharmacy[];
  selectedPharmacyId: string;
  onSelectPharmacy: (id: string) => void;
  onSignOut: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  counts: {
    emergencyCount: number;
    inventoryAlertsCount: number;
  };
}

const navItems: Array<{
  id: TabKey;
  label: string;
  icon: React.ElementType;
  badgeKey?: "emergencyCount" | "inventoryAlertsCount";
  badgeColor?: string;
}> = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "pharmacies", label: "My Pharmacies", icon: Building2 },
  {
    id: "inventory",
    label: "Inventory",
    icon: Boxes,
    badgeKey: "inventoryAlertsCount",
    badgeColor: "bg-amber-100 text-amber-900",
  },
  {
    id: "emergency",
    label: "Emergency Requests",
    icon: AlertTriangle,
    badgeKey: "emergencyCount",
    badgeColor: "bg-red-100 text-red-700 animate-pulse",
  },
  { id: "analytics", label: "Calls & Analytics", icon: BarChart3 },
  { id: "reviews", label: "Ratings & Reviews", icon: Star },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function DashboardSidebar({
  activeTab,
  onSelectTab,
  owner,
  pharmacies,
  selectedPharmacyId,
  onSelectPharmacy,
  onSignOut,
  isOpenMobile,
  onCloseMobile,
  counts,
}: DashboardSidebarProps) {
  const currentPharmacy = pharmacies.find((p) => p.id === selectedPharmacyId) || pharmacies[0];

  const content = (
    <aside className="flex h-full w-72 flex-col justify-between border-r border-ink/10 bg-cream/70 p-5 backdrop-blur-md">
      {/* Brand Header */}
      <div>
        <div className="flex items-center justify-between pb-6">
          <BrandMark />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-full p-1.5 text-ink/40 hover:bg-ink/5 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pharmacy Selector Switcher */}
        {pharmacies.length > 0 ? (
          <div className="mb-6 rounded-[16px] border border-ink/10 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink/40">
                Active Store
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                  currentPharmacy?.status === "Active"
                    ? "bg-[#EAF8D6] text-brand"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {currentPharmacy?.status || "Under verification"}
              </span>
            </div>
            <div className="relative mt-2">
              <select
                value={selectedPharmacyId}
                onChange={(e) => onSelectPharmacy(e.target.value)}
                className="w-full appearance-none rounded-[10px] bg-cream/50 px-3 py-2 pr-8 text-xs font-extrabold text-ink outline-none focus:ring-1 focus:ring-brand"
              >
                {pharmacies.map((pharmacy) => (
                  <option key={pharmacy.id} value={pharmacy.id}>
                    {pharmacy.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" />
            </div>
          </div>
        ) : null}

        {/* Nav Links */}
        <nav className="space-y-1" aria-label="Dashboard sidebar navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badgeValue = item.badgeKey ? counts[item.badgeKey] : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-[14px] px-3.5 py-3 text-xs font-extrabold transition-all duration-150 ${
                  isActive
                    ? "bg-ink text-cream shadow-sm"
                    : "text-ink/60 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? "text-lime" : "text-ink/45"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>

                {badgeValue > 0 ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      isActive ? "bg-lime text-ink" : item.badgeColor || "bg-ink/10 text-ink"
                    }`}
                  >
                    {badgeValue}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Owner Profile & Logout Bottom Bar */}
      <div className="border-t border-ink/10 pt-4">
        <div className="flex items-center justify-between rounded-[16px] bg-white p-3 shadow-sm">
          <div className="truncate pr-2">
            <p className="truncate text-xs font-extrabold text-ink">
              {owner?.fullName || "Pharmacy Owner"}
            </p>
            <p className="truncate text-[10px] font-semibold text-ink/45">
              {owner?.email || "owner@medifind.health"}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-cream text-ink/50 transition-colors hover:bg-red-50 hover:text-red-600"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">{content}</div>

      {/* Mobile Drawer Overlay */}
      {isOpenMobile ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 w-72 max-w-xs">{content}</div>
        </div>
      ) : null}
    </>
  );
}
