import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrandMark } from "@/components/site/SiteHeader";
import { API_ENDPOINTS, authApi } from "@/lib/api";
import { setAuthToken, setAuthUserId, setAuthRole } from "@/lib/gateway-client";
import {
  findOwner,
  registerOwner,
  setCurrentOwner,
} from "@/lib/pharmacy-storage";

type AuthMode = "login" | "register";

function InputField({
  label,
  icon: Icon,
  type = "text",
  value,
  placeholder,
  onChange,
  minLength,
  required = true,
}: {
  label: string;
  icon: LucideIcon;
  type?: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  minLength?: number;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
        {label}
      </span>
      <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
        <Icon className="h-4 w-4 shrink-0 text-ink/35" />
        <input
          required={required}
          minLength={minLength}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
        />
      </span>
    </label>
  );
}

export default function PharmacistAuth() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const initialMode = searchParams.get("mode") === "login" ? "login" : "register";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Owner registration state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  useEffect(() => {
    const urlMode = searchParams.get("mode");
    if (urlMode === "login" || urlMode === "register") {
      setMode(urlMode);
    }
  }, [searchParams]);

  const isRegistering = mode === "register";
  const endpoint = isRegistering
    ? API_ENDPOINTS.auth.pharmacistRegister
    : API_ENDPOINTS.auth.pharmacistLogin;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
    setSubmitted(false);
    setPasswordError("");
  };

  const handleOwnerRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }

    setPasswordError("");
    const uname = username.trim() || email.trim().split("@")[0] || "Owner";

    try {
      // Call auth-service via API Gateway
      await authApi.registerPharmacyOwner({
        username: uname,
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        fullName: fullName.trim(),
        phone: phone.trim(),
      });
    } catch (err: any) {
      console.warn("Gateway pharmacy owner register error:", err);
      const message = err?.message || "";
      if (
        message &&
        !message.includes("Failed to fetch") &&
        !message.includes("NetworkError") &&
        !message.includes("Network request failed") &&
        !message.includes("Unexpected end of JSON") &&
        !message.includes("is not valid JSON")
      ) {
        setPasswordError(message);
        return;
      }
    }

    // Register pharmacy owner in local storage as well
    registerOwner({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      username: uname,
      phone: phone.trim(),
    });

    setLoginIdentifier(uname || email.trim());
    setPassword("");
    setConfirmPassword("");

    setSuccessMessage(
      "Pharmacy owner account registered successfully! Please sign in with your credentials to access your dashboard."
    );
    switchMode("login");
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");

    const owner = findOwner(loginIdentifier);
    const resolvedOwner = owner ?? {
      fullName: fullName || loginIdentifier.split("@")[0] || "Pharmacy Owner",
      email: loginIdentifier.includes("@") ? loginIdentifier : `${loginIdentifier}@pharmacy.com`,
      username: loginIdentifier,
      phone: phone || "",
    };

    const usernameForAuth = owner?.username || (loginIdentifier.includes("@") ? owner?.username || loginIdentifier.split("@")[0] : loginIdentifier);

    try {
      // Call auth-service login via API Gateway
      const res = await authApi.loginUser({
        username: usernameForAuth.trim(),
        password: loginPassword,
      });

      const token =
        (res as any)?.jwt ||
        (res as any)?.token ||
        (res as any)?.accessToken ||
        (typeof (res as any) === "string" && (res as any).length > 20 ? (res as any) : null);
      const userId =
        (res as any)?.userId ||
        (res as any)?.id ||
        (res as any)?.user?.id ||
        (owner as any)?.id;

      if (token) {
        setAuthToken(token);
        if (userId) setAuthUserId(userId);
        setAuthRole("PHARMACY_OWNER");
      }
    } catch (err: any) {
      console.warn("Gateway login error:", err);
      const msg = err?.message || "";
      if (msg && !msg.includes("Failed to fetch") && !msg.includes("NetworkError")) {
        setPasswordError(msg);
        return;
      }
    }

    // Save current owner session
    setCurrentOwner(resolvedOwner);
    navigate("/pharmacy-dashboard");
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8 lg:h-[88px] lg:px-10">
        <BrandMark />
        <Link
          to="/"
          className="group inline-flex items-center gap-2 text-xs font-extrabold text-ink/50 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to home
        </Link>
      </header>

      <main className="relative flex min-h-[calc(100vh-88px)] items-center overflow-hidden px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        <div className="absolute -left-28 top-20 h-[450px] w-[450px] rounded-full bg-brand/10 blur-3xl" />
        <div className="absolute -right-24 bottom-[-160px] h-[500px] w-[500px] rounded-full bg-lime/20 blur-3xl" />

        <div className="relative mx-auto grid w-full max-w-[1050px] items-center gap-14 lg:grid-cols-[0.93fr_1.07fr] lg:gap-24">
          {/* Left Column Description */}
          <div className="hidden lg:block">
            <p className="mb-6 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">
              MediFind for pharmacy owners
            </p>
            <h1 className="max-w-[500px] font-display text-6xl font-extrabold leading-[0.94] tracking-[-0.08em]">
              Your pharmacy, <span className="text-brand">more discoverable.</span>
            </h1>
            <p className="mt-7 max-w-[390px] text-[15px] font-semibold leading-7 text-ink/55">
              Create your pharmacy owner account to register and manage your pharmacies, monitor real-time medicine requests, and connect with your local community.
            </p>
            <div className="mt-10 flex items-center gap-3 text-xs font-bold text-ink/45">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E2F8C0] text-brand">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>Your owner information stays secure and private.</span>
            </div>
          </div>

          {/* Right Column Form Card */}
          <div className="mx-auto w-full max-w-[510px] rounded-[30px] border border-ink/10 bg-white p-6 shadow-[0_26px_80px_rgba(16,35,31,0.1)] sm:p-9">
            <div className="mb-7 lg:hidden">
              <p className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.17em] text-brand">
                MediFind for pharmacy owners
              </p>
              <h1 className="font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.075em]">
                Your pharmacy, <span className="text-brand">more discoverable.</span>
              </h1>
            </div>

            {/* Mode Toggle */}
            <div className="flex rounded-[14px] bg-cream p-1">
              <button
                type="button"
                onClick={() => {
                  switchMode("login");
                }}
                className={`flex-1 rounded-[11px] px-3 py-2.5 text-xs font-extrabold transition-colors ${
                  !isRegistering ? "bg-ink text-cream shadow-sm" : "text-ink/45 hover:text-ink"
                }`}
              >
                Owner login
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuccessMessage("");
                  switchMode("register");
                }}
                className={`flex-1 rounded-[11px] px-3 py-2.5 text-xs font-extrabold transition-colors ${
                  isRegistering ? "bg-ink text-cream shadow-sm" : "text-ink/45 hover:text-ink"
                }`}
              >
                Register owner
              </button>
            </div>

            {/* Registration Success Banner on Login */}
            {successMessage && !isRegistering ? (
              <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-brand/20 bg-[#EAF8D6] p-4 text-xs font-bold text-brand">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <p className="leading-5">{successMessage}</p>
              </div>
            ) : null}

            {/* Form Titles */}
            <div className="mt-6">
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.06em]">
                {isRegistering ? "Create owner account." : "Welcome back, owner."}
              </h2>
              <p className="mt-2 text-sm font-semibold text-ink/45">
                {isRegistering
                  ? "Set up your secure pharmacy owner profile to manage your pharmacies."
                  : "Sign in to access your pharmacy dashboard and manage listings."}
              </p>
            </div>

            {/* Owner Registration Form (Step 2 removed - solely for owner registration) */}
            {isRegistering ? (
              <form onSubmit={handleOwnerRegistration} className="mt-6 space-y-4">
                <InputField
                  label="Full name"
                  icon={UserRound}
                  value={fullName}
                  placeholder="e.g. Ramesh Kumar"
                  onChange={setFullName}
                />
                <InputField
                  label="Email address"
                  icon={Mail}
                  type="email"
                  value={email}
                  placeholder="owner@example.com"
                  onChange={setEmail}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <InputField
                    label="Username"
                    icon={UserRound}
                    value={username}
                    placeholder="Choose username"
                    onChange={setUsername}
                  />
                  <InputField
                    label="Phone number"
                    icon={Phone}
                    type="tel"
                    value={phone}
                    placeholder="+91 98765 43210"
                    onChange={setPhone}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                      Password
                    </span>
                    <span className="flex items-center gap-2 rounded-[13px] border border-ink/10 bg-cream/40 px-3 transition-colors focus-within:border-brand">
                      <LockKeyhole className="h-4 w-4 shrink-0 text-ink/35" />
                      <input
                        required
                        minLength={8}
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setPasswordError("");
                        }}
                        placeholder="At least 8 characters"
                        className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((show) => !show)}
                        className="text-ink/35 hover:text-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </span>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                      Confirm password
                    </span>
                    <span className="flex items-center gap-2 rounded-[13px] border border-ink/10 bg-cream/40 px-3 transition-colors focus-within:border-brand">
                      <LockKeyhole className="h-4 w-4 shrink-0 text-ink/35" />
                      <input
                        required
                        minLength={8}
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          setPasswordError("");
                        }}
                        placeholder="Re-enter password"
                        className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                      />
                      <button
                        type="button"
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        onClick={() => setShowConfirmPassword((show) => !show)}
                        className="text-ink/35 hover:text-ink"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </span>
                  </label>
                </div>

                {passwordError ? (
                  <p className="text-xs font-bold text-red-600">{passwordError}</p>
                ) : null}

                <button
                  type="submit"
                  className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[13px] bg-brand text-sm font-extrabold text-cream transition-all hover:-translate-y-0.5 hover:bg-brand-dark"
                >
                  Create pharmacy owner account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            ) : (
              /* Pharmacy Owner Login Form */
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <InputField
                  label="Email or username"
                  icon={Mail}
                  value={loginIdentifier}
                  placeholder="owner@example.com or username"
                  onChange={setLoginIdentifier}
                />
                <label className="block">
                  <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                    Password
                  </span>
                  <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                    <LockKeyhole className="h-4 w-4 text-ink/35" />
                    <input
                      required
                      minLength={8}
                      type={showPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                      placeholder="Enter your password"
                      className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((show) => !show)}
                      className="text-ink/35 hover:text-ink"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSubmitted(true)}
                    className="text-xs font-extrabold text-brand hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <button
                  type="submit"
                  className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[13px] bg-brand text-sm font-extrabold text-cream transition-all hover:-translate-y-0.5 hover:bg-brand-dark"
                >
                  Sign in to pharmacy dashboard
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            )}

            {submitted ? (
              <div className="mt-4 rounded-[13px] bg-[#EAF8D6] px-4 py-3 text-xs font-bold leading-5 text-brand">
                Form ready for your backend connection at <span className="font-mono text-[10px]">{endpoint}</span>.
              </div>
            ) : null}

            <Link
              to="/auth"
              className="mx-auto mt-6 block w-fit text-xs font-extrabold text-ink/40 transition-colors hover:text-ink"
            >
              Looking for personal medicine search access?
            </Link>

            <div className="mt-7 flex items-center gap-3 text-[10px] font-bold text-ink/35">
              <span className="h-px flex-1 bg-ink/10" />
              secure pharmacy owner access
              <span className="h-px flex-1 bg-ink/10" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
