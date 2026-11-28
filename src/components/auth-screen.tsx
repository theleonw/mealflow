import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Leaf, Lock, Mail, ArrowRight, Sparkles } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { readStoredPlan } from "@/lib/nutrition-plan";
import { readPendingPlan, savePlan, writePendingPlan } from "@/lib/save-plan";
import { useMealFlow } from "./mealflow-provider";
import bowl from "@/assets/meal-bowl.jpg";

const GoogleIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export function AuthScreen() {
  const navigate = useNavigate();
  const { refresh } = useMealFlow();
  const pending = typeof window !== "undefined" ? readPendingPlan() : null;
  const [mode, setMode] = useState<"signin" | "signup">(pending ? "signup" : "signin");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  async function afterAuth() {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return;
    const plan = readPendingPlan();
    if (plan) {
      const error = await savePlan(user, plan);
      if (error)
        toast.error("We could not save your plan. You can redo the survey from your profile.");
      else {
        writePendingPlan(null);
        toast.success("Your nutrition plan is saved");
      }
    }
    await refresh();
    const hasPlan = plan || readStoredPlan(user.user_metadata);
    void navigate({ to: hasPlan ? "/" : "/onboarding" });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/login" },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(email);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      toast.success("Welcome to your flow");
      await afterAuth();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    const input = document.querySelector<HTMLInputElement>("#auth-email");
    const email = input?.value.trim();
    if (!email) {
      toast("Type your email first, then tap “Forgot password?”.");
      input?.focus();
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    if (error) toast.error(error.message);
    else toast.success("Check your email for a reset link.");
  }

  async function oauth(provider: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/login",
    });
    if (r.error) toast.error(r.error.message);
    else if (!("redirected" in r && r.redirected)) await afterAuth();
  }

  return (
    <div className="auth-page">
      <div className="auth-visual" aria-hidden="true">
        <img src={bowl} alt="" />
        <div className="auth-visual-copy">
          <span className="eyebrow text-white/90 flex items-center gap-2">
            <Sparkles size={14} /> Personal nutrition
          </span>
          <p>A plan that fits your body, your allergies and your wallet.</p>
        </div>
      </div>
      <main className="auth-panel">
        <Link to="/" className="brand auth-brand">
          <span className="brand-icon">
            <Leaf size={22} />
          </span>
          mealflow<span className="text-fresh">.</span>
        </Link>
        {sent ? (
          <div className="auth-card text-center">
            <span className="auth-badge mx-auto">
              <Mail />
            </span>
            <h1 className="auth-title mt-5">Check your inbox</h1>
            <p className="subtle mt-3">
              We sent a confirmation link to <strong className="text-foreground">{sent}</strong>.
              Open it on this phone to finish creating your account
              {pending ? " and save your plan" : ""}.
            </p>
            <Button
              variant="outline"
              className="w-full mt-7 h-12"
              onClick={() => {
                setSent(null);
                setMode("signin");
              }}
            >
              I confirmed it, sign me in
            </Button>
          </div>
        ) : (
          <div className="auth-card">
            <h1 className="auth-title">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </h1>
            <p className="subtle mt-2">
              {pending
                ? "Your plan is ready. Create an account to save it."
                : mode === "signup"
                  ? "Start eating better, on your budget."
                  : "Sign in to continue your flow."}
            </p>
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => setMode("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => setMode("signup")}
              >
                Create account
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <Button
                type="button"
                variant="outline"
                className="auth-social"
                onClick={() => void oauth("google")}
              >
                <GoogleIcon />
                Continue with Google
              </Button>
              <Button
                type="button"
                variant="outline"
                className="auth-social"
                onClick={() => void oauth("lovable")}
              >
                <LovableMark />
                Continue with Lovable
              </Button>
            </div>
            <div className="auth-divider">
              <span>or with email</span>
            </div>
            <form onSubmit={submit} className="grid grid-cols-1 gap-4">
              <label className="auth-field">
                <span>Email</span>
                <div>
                  <Mail size={18} />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@email.com"
                    required
                  />
                </div>
              </label>
              <label className="auth-field">
                <span>Password</span>
                <div>
                  <Lock size={18} />
                  <input
                    name="password"
                    type={show ? "text" : "password"}
                    minLength={8}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye"
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              {mode === "signin" && (
                <button
                  type="button"
                  className="auth-link justify-self-end"
                  onClick={() => void forgot()}
                >
                  Forgot password?
                </button>
              )}
              <Button disabled={busy} className="h-12 text-[15px] gap-2">
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
                {!busy && <ArrowRight size={18} />}
              </Button>
            </form>
            <p className="subtle text-center mt-6">
              {mode === "signup" ? "Already have an account? " : "New to MealFlow? "}
              <button
                type="button"
                className="auth-link"
                onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
              >
                {mode === "signup" ? "Sign in" : "Create an account"}
              </button>
            </p>
            {!pending && (
              <Link to="/onboarding" className="auth-cta">
                <Sparkles size={16} />
                Build my nutrition plan first
              </Link>
            )}
            <Link to="/" className="auth-guest">
              Continue as guest
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
