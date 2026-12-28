import {
  AlertTriangle,
  Heart,
  Home,
  LogOut,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Star,
  User,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "@/components/site/SiteHeader";
import { getNormalizedUserProfile, type AppUser, type UserLocation } from "@/lib/user-auth";

export type UserTab = "overview" | "search" | "emergency" | "reviews" | "profile";

interface UserSidebarProps {
  currentTab: UserTab;
  onSelectTab: (tab: UserTab) => void;
  currentUser: AppUser | null;
  userLocation: UserLocation;
  onOpenLocationModal: () => void;
  onOpenEmergencyModal: () => void;
  activeEmergencyCount: number;
  onSignOut: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function UserSidebar({
  currentTab,
  onSelectTab,
  currentUser,
  userLocation,
  onOpenLocationModal,
  onOpenEmergencyModal,
  activeEmergencyCount,
  onSignOut,
  isMobileOpen,
  onCloseMobile,
}: UserSidebarProps) {
  const navItems = [
    { id: "overview" as UserTab, label: "Dashboard", icon: Home },
    { id: "search" as UserTab, label: "Find Medicine & Map", icon: Search },
    {
      id: "emergency" as UserTab,
      label: "Emergency SOS",
      icon: AlertTriangle,
      badge: activeEmergencyCount > 0 ? `${activeEmergencyCount} Active` : undefined,
      badgeColor: "bg-red-600 text-white",
    },
    { id: "reviews" as UserTab, label: "Rate Pharmacies", icon: Star },
    { id: "profile" as UserTab, label: "My Profile", icon: User },
  ];

  const norm = getNormalizedUserProfile(currentUser);
  const displayName = `${norm.firstName} ${norm.lastName}`.trim() || currentUser?.username || "Patient";
  const avatarLetter = (displayName.charAt(0) || "P").toUpperCase();

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col justify-between border-r border-ink/10 bg-cream/80 text-ink backdrop-blur-md transition-transform duration-300 lg:static lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col p-5">
          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-ink/10 pb-5">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="rounded-full border border-brand/20 bg-brand/10 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-brand">
                Patient
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-full p-1.5 text-ink/40 hover:bg-ink/5 hover:text-ink lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* User Profile Snippet */}
          <div className="mt-5 rounded-[20px] border border-ink/10 bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-3">
              {currentUser?.profileImage ? (
                <img
                  src={currentUser.profileImage}
                  alt={displayName}
                  className="h-10 w-10 rounded-full object-cover border border-ink/10"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lime font-display text-sm font-extrabold text-ink shadow-xs">
                  {avatarLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-ink">
                  {displayName}
                </p>
                <p className="truncate text-[10px] font-semibold text-ink/50">
                  {currentUser?.email || ""}
                </p>
              </div>
            </div>

            {/* Exact Location Display */}
            <div className="mt-3 flex items-center justify-between rounded-xl bg-cream/70 border border-ink/5 px-2.5 py-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 truncate text-ink/75">
                <MapPin className="h-3 w-3 text-brand shrink-0" />
                <span className="truncate font-bold">{userLocation.label}</span>
              </div>
              <button
                type="button"
                onClick={onOpenLocationModal}
                className="font-extrabold text-brand hover:underline shrink-0 text-[10px]"
              >
                Change
              </button>
            </div>
          </div>

          {/* Emergency SOS Quick Button */}
          <div className="mt-4">
            <button
              type="button"
              onClick={onOpenEmergencyModal}
              className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-red-700"
            >
              <AlertTriangle className="h-4 w-4" />
              Emergency SOS
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`group flex w-full items-center justify-between rounded-[14px] px-3.5 py-2.5 text-xs font-extrabold transition-all duration-150 ${
                    isActive
                      ? "bg-ink text-cream shadow-sm"
                      : "text-ink/65 hover:bg-ink/5 hover:text-ink"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? "text-lime" : "text-ink/40"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase ${
                        isActive ? "bg-lime text-ink" : item.badgeColor
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="border-t border-ink/10 p-5">
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-xs font-extrabold text-ink/60 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
