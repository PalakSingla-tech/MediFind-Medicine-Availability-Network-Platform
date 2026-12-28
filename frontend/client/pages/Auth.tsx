import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState, type FormEvent, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrandMark } from "@/components/site/SiteHeader";
import { API_ENDPOINTS, authApi } from "@/lib/api";
import { setAuthToken, setAuthUserId, setAuthRole } from "@/lib/gateway-client";
import { setCurrentUser, registerLocalUser, findLocalUser } from "@/lib/user-auth";
import { toast } from "sonner";

type AuthMode = "sign-in" | "sign-up";

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = searchParams.get("mode") === "sign-up" ? "sign-up" : "sign-in";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    searchParams.get("registered") === "true"
      ? "Registration successful! Please sign in with your credentials to continue."
      : ""
  );

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const urlMode = searchParams.get("mode");
    if (urlMode === "sign-up" || urlMode === "sign-in") {
      setMode(urlMode);
    }
    if (searchParams.get("registered") === "true") {
      setSuccessMessage("Registration successful! Please sign in with your credentials to continue.");
    }
  }, [searchParams]);

  const isSignUp = mode === "sign-up";

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
    setSubmitted(false);
    setPasswordError("");
    if (nextMode === "sign-up") {
      setSuccessMessage("");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSignUp) {
      if (password !== confirmPassword) {
        setPasswordError("Passwords do not match.");
        setSubmitted(false);
        return;
      }
      if (password.length < 8) {
        setPasswordError("Password must be at least 8 characters long.");
        setSubmitted(false);
        return;
      }

      setPasswordError("");
      setLoading(true);

      const uname = username.trim() || email.split("@")[0] || "User";
      const mail = email.trim();

      try {
        // Register via auth-service through Gateway/proxy directly into PostgreSQL DB
        const regResult = await authApi.registerUser({
          username: uname,
          email: mail,
          password,
          confirmPassword,
        });
        console.log("User successfully registered in backend DB:", regResult);
      } catch (err: any) {
        console.error("Auth registration error:", err);
        const message = err?.message || "Registration failed. Please check server connection.";
        setPasswordError(message);
        setLoading(false);
        return;
      }

      // Save user in local list to keep username/email mapping for convenient sign-in
      registerLocalUser({
        username: uname,
        email: mail,
        password,
      });

      // Clear password fields & prefill username for immediate login
      setPassword("");
      setConfirmPassword("");
      setEmail(uname);
      setUsername("");

      const msg = `Registration successful for "${uname}"! Please log in with your credentials to continue.`;
      setSuccessMessage(msg);
      toast.success("Registered successfully! Please log in.");

      // Switch to sign-in mode and update search params
      setMode("sign-in");
      setSearchParams({ mode: "sign-in", registered: "true" });
      setLoading(false);
      return;
    }

    // Sign-in Mode
    setPasswordError("");
    setLoading(true);

    const loginIdentifier = email.trim();
    const localUser = findLocalUser(loginIdentifier);
    const uname = localUser?.username || (loginIdentifier.includes("@") ? loginIdentifier.split("@")[0] : loginIdentifier);
    const mail = localUser?.email || (loginIdentifier.includes("@") ? loginIdentifier : `${loginIdentifier}@example.com`);

    try {
      // Login via auth-service
      // Backend expects username for authentication
      const usernameForAuth = localUser?.username || loginIdentifier;
      let loginRes: any;

      try {
        loginRes = await authApi.loginUser({
          username: usernameForAuth,
          password,
        });
      } catch (firstErr: any) {
        // If an email was provided (e.g. palak@gmail.com) and failed because backend only searches by username,
        // try the username prefix as a fallback
        if (usernameForAuth.includes("@")) {
          const prefix = usernameForAuth.split("@")[0];
          try {
            loginRes = await authApi.loginUser({
              username: prefix,
              password,
            });
          } catch {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }

      const token =
        (loginRes as any)?.jwt ||
        (loginRes as any)?.token ||
        (loginRes as any)?.accessToken ||
        (typeof (loginRes as any) === "string" && (loginRes as any).length > 20 ? (loginRes as any) : null);
      const userId =
        (loginRes as any)?.userId ||
        (loginRes as any)?.id ||
        (loginRes as any)?.user?.id;

      if (token) {
        setAuthToken(token);
        if (userId) setAuthUserId(userId);
        setAuthRole("PATIENT");

        setCurrentUser({
          id: userId || (loginRes as any)?.userId || 1,
          authUserId: userId || (loginRes as any)?.userId || 1,
          username: localUser?.username || uname,
          email: localUser?.email || mail,
          location: "Koramangala, Bengaluru",
        });

        toast.success(`Welcome back, ${localUser?.username || uname}!`);
        navigate("/dashboard");
        return;
      } else {
        const isEmailInput = loginIdentifier.includes("@");
        const errorMsg = isEmailInput
          ? "Invalid credentials. Please enter your registered Username (e.g. palak123) rather than your email address, and verify your password."
          : "Invalid username or password. Please check your credentials and try again.";
        setPasswordError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (err: any) {
      console.warn("Gateway auth error:", err);
      const rawMsg = err?.message || "";
      const isEmailInput = loginIdentifier.includes("@");
      let friendlyMsg = "Invalid username or password. Please check your credentials and try again.";

      if (rawMsg.includes("User doesn't exist") || rawMsg.includes("not exist") || rawMsg.includes("Username not found")) {
        friendlyMsg = isEmailInput
          ? `Account not found for "${loginIdentifier}". Please enter your registered Username (e.g. palak123) instead of your email address.`
          : `Username "${loginIdentifier}" not found. Please verify your username or sign up for an account.`;
      } else if (rawMsg.includes("Invalid") || rawMsg.includes("Bad credentials")) {
        friendlyMsg = "Incorrect password. Please verify your password and try again.";
      } else if (rawMsg.includes("Failed to fetch") || rawMsg.includes("NetworkError")) {
        friendlyMsg = "Unable to connect to the authentication service. Please ensure the server is running.";
      }

      setPasswordError(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setLoading(false);
    }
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
          <div className="hidden lg:block">
            <p className="mb-6 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">
              {isSignUp ? "Welcome to MediFind" : "A better way to find care"}
            </p>
            <h1 className="max-w-[500px] font-display text-6xl font-extrabold leading-[0.94] tracking-[-0.08em]">
              {isSignUp ? (
                <>
                  Welcome to the network. <span className="text-brand">Care starts here.</span>
                </>
              ) : (
                <>
                  Care is a network. <span className="text-brand">You’re in it.</span>
                </>
              )}
            </h1>
            <p className="mt-7 max-w-[390px] text-[15px] font-semibold leading-7 text-ink/55">
              {isSignUp
                ? "Create your account and join a community making medicine access easier across India."
                : "Sign in to pick up where you left off, or create your MediFind account to make medicine access easier from here on out."}
            </p>
            <div className="mt-10 flex items-center gap-3 text-xs font-bold text-ink/45">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E2F8C0] text-brand">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>Your information stays private and secure.</span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[470px] rounded-[30px] border border-ink/10 bg-white p-6 shadow-[0_26px_80px_rgba(16,35,31,0.1)] sm:p-9">
            <div className="mb-8 lg:hidden">
              <p className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.17em] text-brand">
                Welcome to MediFind
              </p>
              <h1 className="font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.075em]">
                Care is a network. <span className="text-brand">You’re in it.</span>
              </h1>
            </div>

            {/* Mode Tabs */}
            <div className="flex rounded-[14px] bg-cream p-1">
              <button
                type="button"
                onClick={() => switchMode("sign-in")}
                className={`flex-1 rounded-[11px] px-3 py-2.5 text-xs font-extrabold transition-colors ${
                  !isSignUp ? "bg-ink text-cream shadow-sm" : "text-ink/45 hover:text-ink"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode("sign-up")}
                className={`flex-1 rounded-[11px] px-3 py-2.5 text-xs font-extrabold transition-colors ${
                  isSignUp ? "bg-ink text-cream shadow-sm" : "text-ink/45 hover:text-ink"
                }`}
              >
                Create account
              </button>
            </div>

            {/* Success Message Banner */}
            {successMessage && !isSignUp ? (
              <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-brand/20 bg-[#EAF8D6] p-4 text-xs font-bold text-brand animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div className="space-y-0.5">
                  <p className="text-[13px] font-extrabold leading-snug">Registration Successful!</p>
                  <p className="text-[12px] font-semibold text-ink/75 leading-relaxed">
                    {successMessage}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Form Headers */}
            <div className="mt-8">
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.06em]">
                {isSignUp ? "Make access easier." : "Welcome back."}
              </h2>
              <p className="mt-2 text-sm font-semibold text-ink/45">
                {isSignUp
                  ? "Join thousands across India making medicine access simpler."
                  : "Your medicine search starts here."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {isSignUp ? (
                <label className="block">
                  <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                    Username
                  </span>
                  <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                    <UserRound className="h-4 w-4 text-ink/35" />
                    <input
                      required
                      type="text"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      placeholder="Choose a username"
                      className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                    />
                  </span>
                </label>
              ) : null}

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  {isSignUp ? "Email address" : "Username or registered email"}
                </span>
                <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                  <Mail className="h-4 w-4 text-ink/35" />
                  <input
                    required
                    type={isSignUp ? "email" : "text"}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={isSignUp ? "you@example.com" : "Enter your username (e.g. palak123)"}
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                  />
                </span>
                {!isSignUp && (
                  <span className="mt-1 block text-[11px] font-medium text-ink/40">
                    Enter the username you created during registration (e.g. palak123).
                  </span>
                )}
              </label>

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
                    className="text-ink/35 transition-colors hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>

              {isSignUp ? (
                <label className="block">
                  <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                    Confirm password
                  </span>
                  <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                    <LockKeyhole className="h-4 w-4 text-ink/35" />
                    <input
                      required
                      minLength={8}
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordError("");
                      }}
                      placeholder="Re-enter your password"
                      className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      onClick={() => setShowConfirmPassword((show) => !show)}
                      className="text-ink/35 transition-colors hover:text-ink"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSubmitted(true)}
                    className="text-xs font-extrabold text-brand hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {passwordError ? <p className="text-xs font-bold text-red-600">{passwordError}</p> : null}

              {isSignUp ? (
                <label className="flex items-start gap-2.5 pt-1 text-[11px] font-semibold leading-5 text-ink/45">
                  <input required type="checkbox" className="mt-1 accent-brand" />
                  <span>I agree to MediFind’s terms and understand how my information is used.</span>
                </label>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[13px] bg-brand text-sm font-extrabold text-cream transition-all hover:-translate-y-0.5 hover:bg-brand-dark disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{isSignUp ? "Creating account..." : "Signing in..."}</span>
                  </>
                ) : (
                  <>
                    {isSignUp ? "Create my account" : "Sign in to MediFind"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            {submitted ? (
              <div className="mt-4 rounded-[13px] bg-[#EAF8D6] px-4 py-3 text-xs font-bold leading-5 text-brand">
                Form ready for your backend connection at{" "}
                <span className="font-mono text-[10px]">
                  {isSignUp ? API_ENDPOINTS.auth.signUp : API_ENDPOINTS.auth.signIn}
                </span>
                . No server has been added.
              </div>
            ) : null}

            <div className="mt-7 flex items-center gap-3 text-[10px] font-bold text-ink/35">
              <span className="h-px flex-1 bg-ink/10" />
              secure access
              <span className="h-px flex-1 bg-ink/10" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
