import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import { BrandMark } from "@/components/site/SiteHeader";
import { authApi } from "@/lib/api";
import {
  setAuthToken,
  setAuthUserId,
  setAuthRole,
  getAuthRole,
} from "@/lib/gateway-client";
import { toast } from "sonner";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage("Please enter both administrator username and password.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await authApi.loginUser({
        username: username.trim(),
        password: password.trim(),
      });

      const token =
        (res as any)?.jwt ||
        (res as any)?.token ||
        (res as any)?.accessToken ||
        (typeof res === "string" && (res as string).length > 20 ? (res as string) : null);
      const userId = (res as any)?.userId || (res as any)?.id || (res as any)?.user?.id;

      if (token) {
        setAuthToken(token);
        if (userId) {
          setAuthUserId(userId);
        }
        setAuthRole("ROLE_ADMIN");

        toast.success("Administrator authentication verified");
        navigate("/admin");
        return;
      }

      throw new Error(
        "Invalid response from authentication service. Verify your administrator credentials."
      );
    } catch (err: any) {
      const msg =
        err?.message ||
        "Authentication failed. Please verify administrator credentials.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background flex flex-col justify-between">
      {/* Top Header */}
      <header className="px-6 py-4 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <BrandMark />
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg border border-border/50 hover:bg-muted/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Portal
          </Link>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-8">
        <div className="w-full max-w-md">
          {/* Card Wrapper */}
          <div className="relative rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
            {/* Glow accent */}
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-40 h-24 bg-emerald-500/15 blur-3xl rounded-full pointer-events-none" />

            {/* Badge & Title */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-4">
                <ShieldCheck className="h-3.5 w-3.5" />
                MediFind System Administration
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Admin Console
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                Sign in with authorized administrator credentials to manage pharmacy approvals and the medicine master catalog.
              </p>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-6 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  Admin Username or Email
                </label>
                <input
                  type="text"
                  required
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/80 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                    Security Password
                  </label>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-input bg-background/80 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying Authority...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Admin Console</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Note */}
            <div className="mt-6 pt-5 border-t border-border/50 text-center text-xs text-muted-foreground">
              <p>
                Not an administrator?{" "}
                <Link
                  to="/pharmacist-auth"
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                >
                  Pharmacist Login
                </Link>{" "}
                or{" "}
                <Link
                  to="/login"
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                >
                  Patient Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border/30">
        MediFind Health Platform — Confidential Internal Administration
      </footer>
    </div>
  );
}
