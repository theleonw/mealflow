import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { publicWebOrigin, useIsNativeApp } from "@/lib/native";
import { readStoredPlan } from "@/lib/nutrition-plan";
import { readPendingPlan, savePlan, writePendingPlan } from "@/lib/save-plan";
import { useMealFlow } from "./mealflow-provider";
import bowl from "@/assets/meal-bowl.jpg";

import { t } from "@/lib/i18n";
const GoogleIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
    <path
      className="google-blue"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      className="google-green"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      className="google-yellow"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      className="google-red"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export function AuthScreen() {
  const navigate = useNavigate();
  const { user, ready, refresh } = useMealFlow();
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const finishing = useRef(false);

  useEffect(() => {
    const plan = readPendingPlan();
    setPending(Boolean(plan));
    if (plan) setMode("signup");
  }, []);

  // Covers email confirmation, full-page OAuth returns and existing sessions.
  useEffect(() => {
    if (!ready || !user || finishing.current) return;
    if (window.location.hash.includes("type=recovery")) {
      void navigate({ to: "/reset-password", replace: true });
      return;
    }
    finishing.current = true;
    void (async () => {
      try {
        const plan = readPendingPlan();
        if (plan) {
          const saveError = await savePlan(user, plan);
          if (saveError) throw saveError;
          writePendingPlan(null);
          await refresh();
        }
        await navigate({
          to: plan || readStoredPlan(user.user_metadata) ? "/" : "/onboarding",
          replace: true,
        });
      } catch {
        setError("Entraste a tu cuenta, pero no pudimos guardar tu plan. Puedes reintentarlo.");
        finishing.current = false;
      }
    })();
  }, [user, ready, navigate, refresh]);

  function report(err: unknown) {
    const message =
      err instanceof Error ? err.message : t("We could not connect. Please try again.");
    setError(
      message.includes("Invalid login credentials")
        ? t("The email or password is not correct.")
        : message.includes("Email not confirmed")
          ? t("Confirm your email before signing in. Check your inbox.")
          : message.includes("rate limit")
            ? t("Too many attempts. Wait a moment and try again.")
            : message,
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const password = String(form.get("password"));
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: publicWebOrigin() },
        });
        if (authError) throw authError;
        if (!data.session) {
          setSent(email.trim());
          return;
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
      }
      await refresh();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    if (!email.trim()) {
      setError(t("Enter your email so we can send you the reset link."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${publicWebOrigin()}/reset-password`,
      });
      if (resetError) throw resetError;
      toast.success(t("If that email has an account, you will get a link to reset your password."));
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  const native = useIsNativeApp();
  async function oauth(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/login`,
      });
      if (result.error) throw result.error;
      if (!("redirected" in result && result.redirected)) await refresh();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-cover">
        <img src={bowl} alt={t("Fresh bowl with chicken, avocado and vegetables")} />
        <div className="auth-cover-inner">
          <Link to="/" className="brand auth-cover-brand">
            <span className="brand-icon">
              <Leaf size={22} />
            </span>
            {t("mealflow")}
            <span className="text-fresh">.</span>
          </Link>
          <div className="auth-cover-copy">
            <span className="auth-kicker">
              <Sparkles size={14} /> {t("YOUR ROUTINE, FRESHER")}
            </span>
            <h2>
              {t("A good day")}
              <br />
              {t("starts on your plate.")}
            </h2>
            <p>{t("Eat well. Enjoy more.")}</p>
          </div>
          <span className="auth-cover-note">
            <Leaf size={14} /> {t("At your pace, every day.")}
          </span>
        </div>
      </header>
      <main className="auth-panel">
        <div className="auth-card">
          {sent ? (
            <div className="text-center">
              <span className="auth-badge mx-auto">
                <Mail />
              </span>
              <p className="auth-kicker mt-5 text-primary">{t("ONE MORE STEP")}</p>
              <h1 className="auth-title mt-2">{t("Check your email")}</h1>
              <p className="subtle mt-3">
                {t("We sent a confirmation link to")}{" "}
                <strong className="text-foreground break-all">{sent}</strong>
                {t(". Open it to activate your account")}
                {pending ? t(" and save your plan") : ""}.
              </p>
              <Button
                variant="outline"
                className="w-full mt-7 h-12"
                onClick={() => {
                  setSent(null);
                  setMode("signin");
                }}
              >
                {t("I confirmed it, sign in")} <ArrowRight />
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="auth-kicker text-primary">
                  {mode === "signup" ? t("YOUR FRESH START") : t("GOOD TO SEE YOU")}
                </span>
                <span className="auth-mini-leaf">
                  <Leaf size={18} />
                </span>
              </div>
              <h1 className="auth-title mt-2">
                {mode === "signup" ? t("Create your account.") : t("Back to your flow.")}
              </h1>
              <p className="subtle mt-2">
                {pending
                  ? t("Your plan is ready. Save it to your account.")
                  : mode === "signup"
                    ? t("A space for you and the way you eat.")
                    : t("Your plan, your pantry and your favorites are waiting.")}
              </p>
              <div className="auth-tabs" role="tablist" aria-label={t("Account access")}>
                <Button
                  type="button"
                  variant="ghost"
                  role="tab"
                  aria-selected={mode === "signin"}
                  disabled={busy}
                  onClick={() => {
                    setMode("signin");
                    setError("");
                  }}
                >
                  {t("Sign in")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  role="tab"
                  aria-selected={mode === "signup"}
                  disabled={busy}
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                >
                  {t("Create account")}
                </Button>
              </div>
              {/* Google blocks its sign-in inside app web views, and Apple then also requires Sign in with Apple, so the store apps use email only. */}
              {!native && (
                <>
                  <div className="grid gap-3">
                    <Button
                      disabled={busy}
                      variant="outline"
                      className="auth-social"
                      onClick={() => void oauth("google")}
                    >
                      <GoogleIcon />
                      {t("Continue with Google")}
                    </Button>
                    <Button
                      disabled={busy}
                      variant="outline"
                      className="auth-social"
                      onClick={() => void oauth("lovable")}
                    >
                      <LovableMark />
                      {t("Continue with Lovable")}
                    </Button>
                  </div>
                  <div className="auth-divider">
                    <span>{t("or with your email")}</span>
                  </div>
                </>
              )}
              <form onSubmit={submit} className="grid gap-4">
                <label className="auth-field">
                  <span>{t("Email")}</span>
                  <div>
                    <Mail size={18} />
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("you@email.com")}
                      required
                      disabled={busy}
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>{t("Password")}</span>
                  <div>
                    <Lock size={18} />
                    <input
                      name="password"
                      type={show ? "text" : "password"}
                      minLength={mode === "signup" ? 8 : 1}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      placeholder={
                        mode === "signup" ? t("At least 8 characters") : t("Your password")
                      }
                      required
                      disabled={busy}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="auth-eye"
                      aria-label={show ? t("Hide password") : t("Show password")}
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </label>
                {mode === "signin" && (
                  <Button
                    type="button"
                    variant="link"
                    disabled={busy}
                    className="auth-link justify-self-end h-auto p-0"
                    onClick={() => void forgot()}
                  >
                    {t("Forgot your password?")}
                  </Button>
                )}
                {error && (
                  <p role="alert" className="auth-error">
                    {error}
                  </p>
                )}
                <Button disabled={busy} type="submit" className="auth-submit h-12">
                  {busy ? (
                    <>
                      <LoaderCircle className="animate-spin" />
                      {t("One moment…")}
                    </>
                  ) : (
                    <>
                      {mode === "signup" ? t("Create my account") : t("Sign in to MealFlow")}
                      <ArrowRight />
                    </>
                  )}
                </Button>
              </form>
              {!pending && (
                <Button variant="link" asChild className="w-full mt-4">
                  <Link to="/onboarding">
                    <Sparkles />
                    {t("Build my plan first")}
                  </Link>
                </Button>
              )}
              <Link to="/" className="auth-guest">
                {t("Explore without an account")} <ArrowRight size={13} />
              </Link>
            </>
          )}
          <p className="auth-trust">
            <ShieldCheck size={15} />
            {t("Your routine is personal. So is your data.")}
          </p>
          <p className="subtle text-center text-xs mt-3">
            {t("By continuing you accept the")}{" "}
            <Link to="/terms" className="underline">
              {t("Terms of use")}
            </Link>{" "}
            {t("and the")}{" "}
            <Link to="/privacy" className="underline">
              {t("Privacy policy")}
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
