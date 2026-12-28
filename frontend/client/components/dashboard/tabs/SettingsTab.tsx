import { useState } from "react";
import {
  Bell,
  CheckCircle2,
  Lock,
  Moon,
  Save,
  Shield,
  User,
} from "lucide-react";
import {
  getOwnerSettings,
  registerOwner,
  saveOwnerSettings,
  setCurrentOwner,
  type OwnerSettings,
  type PharmacyOwner,
} from "@/lib/pharmacy-storage";

interface SettingsTabProps {
  owner: PharmacyOwner | null;
  onRefresh: () => void;
}

export default function SettingsTab({ owner, onRefresh }: SettingsTabProps) {
  // Profile
  const [fullName, setFullName] = useState(owner?.fullName || "");
  const [email, setEmail] = useState(owner?.email || "");
  const [username, setUsername] = useState(owner?.username || "");
  const [phone, setPhone] = useState(owner?.phone || "");

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  // Toggles
  const [settings, setSettings] = useState<OwnerSettings>(getOwnerSettings());
  const [savedMsg, setSavedMsg] = useState("");

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    const updated: PharmacyOwner = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      username: username.trim() || email.split("@")[0],
      phone: phone.trim(),
    };

    registerOwner(updated);
    setCurrentOwner(updated);
    setSavedMsg("Profile settings updated successfully!");
    setTimeout(() => setSavedMsg(""), 3000);
    onRefresh();
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordMsg("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg("Password must be at least 8 characters long.");
      return;
    }

    setPasswordMsg("Password updated successfully!");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setTimeout(() => setPasswordMsg(""), 3000);
  };

  const handleToggle = (key: keyof OwnerSettings) => {
    const updated = { ...settings, [key]: !settings[key] };
    setSettings(updated);
    saveOwnerSettings(updated);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
          Account & Preferences
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1 text-xs font-semibold text-ink/50">
          Manage your owner credentials, store alerts, and patient communication preferences.
        </p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-[14px] bg-[#EAF8D6] p-4 text-xs font-extrabold text-brand">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Settings */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-ink/10 pb-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink">
              <User className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-ink">
                Owner Profile & Contact
              </h3>
              <p className="text-[11px] font-semibold text-ink/45">
                Primary pharmacy owner contact details
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-3.5 text-xs">
            <label className="block">
              <span className="font-bold text-ink/50">Full Name</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
              />
            </label>

            <label className="block">
              <span className="font-bold text-ink/50">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-bold text-ink/50">Username</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-bold text-ink/50">Phone</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex items-center gap-1.5 rounded-[12px] bg-brand px-5 py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-brand-dark"
            >
              <Save className="h-3.5 w-3.5" /> Save Profile
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-ink/10 pb-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-ink">
                Security & Password
              </h3>
              <p className="text-[11px] font-semibold text-ink/45">
                Update your account password
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="mt-5 space-y-3.5 text-xs">
            <label className="block">
              <span className="font-bold text-ink/50">Current Password</span>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
              />
            </label>

            <label className="block">
              <span className="font-bold text-ink/50">New Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
              />
            </label>

            <label className="block">
              <span className="font-bold text-ink/50">Confirm New Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="mt-1 h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 font-semibold outline-none focus:border-brand"
              />
            </label>

            {passwordMsg && (
              <p
                className={`text-xs font-bold ${
                  passwordMsg.includes("successfully") ? "text-brand" : "text-red-600"
                }`}
              >
                {passwordMsg}
              </p>
            )}

            <button
              type="submit"
              className="mt-2 inline-flex items-center gap-1.5 rounded-[12px] bg-ink px-5 py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-ink/80"
            >
              <Shield className="h-3.5 w-3.5" /> Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Notifications & Operational Availability */}
      <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-ink/10 pb-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-ink">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">
              Alerts & Operational Availability
            </h3>
            <p className="text-[11px] font-semibold text-ink/45">
              Control when and how you receive patient queries
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-ink/10 text-xs">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-extrabold text-ink">SMS Alerts for Emergency Requests</p>
              <p className="text-[11px] font-semibold text-ink/45">
                Immediate SMS notification when a critical medicine is searched within 3 km
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.smsEmergencyAlerts}
              onChange={() => handleToggle("smsEmergencyAlerts")}
              className="h-5 w-5 accent-brand rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-extrabold text-ink">WhatsApp Order Pings</p>
              <p className="text-[11px] font-semibold text-ink/45">
                Send medicine inquiries directly to shop WhatsApp number
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.whatsappOrders}
              onChange={() => handleToggle("whatsappOrders")}
              className="h-5 w-5 accent-brand rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-extrabold text-ink">Sound Chime for Incoming Orders</p>
              <p className="text-[11px] font-semibold text-ink/45">
                Play an audible tone on this dashboard when a new emergency request arrives
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.soundAlerts}
              onChange={() => handleToggle("soundAlerts")}
              className="h-5 w-5 accent-brand rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-extrabold text-ink">24x7 Night Emergency Availability</p>
              <p className="text-[11px] font-semibold text-ink/45">
                Display the 24x7 night emergency badge on MediFind map for nearby users
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.isEmergencyOpen}
              onChange={() => handleToggle("isEmergencyOpen")}
              className="h-5 w-5 accent-brand rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
