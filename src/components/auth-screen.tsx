import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Leaf, Lock, Mail, ArrowRight, Sparkles, ShieldCheck, LoaderCircle } from "lucide-react";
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
        await navigate({ to: plan || readStoredPlan(user.user_metadata) ? "/" : "/onboarding", replace: true });
      } catch {
        setError("Entraste a tu cuenta, pero no pudimos guardar tu plan. Puedes reintentarlo.");
        finishing.current = false;
      }
    })();
  }, [user, ready, navigate, refresh]);

  function report(err: unknown) {
    const message = err instanceof Error ? err.message : "No pudimos conectar. Inténtalo de nuevo.";
    setError(message.includes("Invalid login credentials") ? "El correo o la contraseña no son correctos." : message.includes("Email not confirmed") ? "Confirma tu correo antes de entrar. Revisa tu bandeja de entrada." : message.includes("rate limit") ? "Demasiados intentos. Espera un momento y vuelve a probar." : message);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const password = String(form.get("password"));
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: publicWebOrigin() } });
        if (authError) throw authError;
        if (!data.session) { setSent(email.trim()); return; }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
      await refresh();
    } catch (err) { report(err); } finally { setBusy(false); }
  }

  async function forgot() {
    if (!email.trim()) { setError("Escribe tu correo para enviarte el enlace de recuperación."); return; }
    setBusy(true); setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${publicWebOrigin()}/reset-password` });
      if (resetError) throw resetError;
      toast.success("Si el correo tiene una cuenta, recibirás un enlace para recuperar la contraseña.");
    } catch (err) { report(err); } finally { setBusy(false); }
  }

  const native = useIsNativeApp();
  async function oauth(provider: "google" | "lovable") {
    setBusy(true); setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/login` });
      if (result.error) throw result.error;
      if (!("redirected" in result && result.redirected)) await refresh();
    } catch (err) { report(err); } finally { setBusy(false); }
  }

  return <div className="auth-page">
    <header className="auth-cover">
      <img src={bowl} alt="Bowl fresco con pollo, aguacate y verduras" />
      <div className="auth-cover-inner">
        <Link to="/" className="brand auth-cover-brand"><span className="brand-icon"><Leaf size={22}/></span>mealflow<span className="text-fresh">.</span></Link>
        <div className="auth-cover-copy"><span className="auth-kicker"><Sparkles size={14}/> TU RUTINA, MÁS FRESCA</span><h2>Un buen día<br/>empieza en tu plato.</h2><p>Comer bien. Disfrutar más.</p></div>
        <span className="auth-cover-note"><Leaf size={14}/> A tu ritmo, cada día.</span>
      </div>
    </header>
    <main className="auth-panel">
      <div className="auth-card">
        {sent ? <div className="text-center">
          <span className="auth-badge mx-auto"><Mail/></span><p className="auth-kicker mt-5 text-primary">UN PASO MÁS</p><h1 className="auth-title mt-2">Revisa tu correo</h1>
          <p className="subtle mt-3">Enviamos un enlace de confirmación a <strong className="text-foreground break-all">{sent}</strong>. Ábrelo para activar tu cuenta{pending ? " y guardar tu plan" : ""}.</p>
          <Button variant="outline" className="w-full mt-7 h-12" onClick={()=>{setSent(null);setMode("signin");}}>Ya lo confirmé, entrar <ArrowRight/></Button>
        </div> : <>
          <div className="flex items-center justify-between gap-3"><span className="auth-kicker text-primary">{mode === "signup" ? "TU NUEVO COMIENZO" : "QUÉ BUENO VERTE"}</span><span className="auth-mini-leaf"><Leaf size={18}/></span></div>
          <h1 className="auth-title mt-2">{mode === "signup" ? "Crea tu cuenta." : "Vuelve a tu flow."}</h1>
          <p className="subtle mt-2">{pending ? "Tu plan está listo. Guárdalo en tu cuenta." : mode === "signup" ? "Un espacio para ti y tu alimentación." : "Tu plan, tu despensa y tus favoritos te esperan."}</p>
          <div className="auth-tabs" role="tablist" aria-label="Acceso a la cuenta">
            <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signin"} disabled={busy} onClick={()=>{setMode("signin");setError("");}}>Entrar</Button>
            <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signup"} disabled={busy} onClick={()=>{setMode("signup");setError("");}}>Crear cuenta</Button>
          </div>
          {/* Google blocks its sign-in inside app web views, and Apple then also requires Sign in with Apple, so the store apps use email only. */}
          {!native && <><div className="grid gap-3"><Button disabled={busy} variant="outline" className="auth-social" onClick={()=>void oauth("google")}><GoogleIcon/>Continuar con Google</Button><Button disabled={busy} variant="outline" className="auth-social" onClick={()=>void oauth("lovable")}><LovableMark/>Continuar con Lovable</Button></div>
          <div className="auth-divider"><span>o con tu correo</span></div></>}
          <form onSubmit={submit} className="grid gap-4">
            <label className="auth-field"><span>Correo electrónico</span><div><Mail size={18}/><input id="auth-email" name="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com" required disabled={busy}/></div></label>
            <label className="auth-field"><span>Contraseña</span><div><Lock size={18}/><input name="password" type={show ? "text" : "password"} minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "Al menos 8 caracteres" : "Tu contraseña"} required disabled={busy}/><Button type="button" variant="ghost" size="icon" className="auth-eye" aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={()=>setShow(!show)}>{show ? <EyeOff/> : <Eye/>}</Button></div></label>
            {mode === "signin" && <Button type="button" variant="link" disabled={busy} className="auth-link justify-self-end h-auto p-0" onClick={()=>void forgot()}>¿Olvidaste tu contraseña?</Button>}
            {error && <p role="alert" className="auth-error">{error}</p>}
            <Button disabled={busy} type="submit" className="auth-submit h-12">{busy ? <><LoaderCircle className="animate-spin"/>Un momento…</> : <>{mode === "signup" ? "Crear mi cuenta" : "Entrar a MealFlow"}<ArrowRight/></>}</Button>
          </form>
          {!pending && <Button variant="link" asChild className="w-full mt-4"><Link to="/onboarding"><Sparkles/>Crear mi plan primero</Link></Button>}
          <Link to="/" className="auth-guest">Explorar sin cuenta <ArrowRight size={13}/></Link>
        </>}
        <p className="auth-trust"><ShieldCheck size={15}/>Tu rutina es personal. Tus datos también.</p>
        <p className="subtle text-center text-xs mt-3">Al continuar aceptas los <Link to="/terms" className="underline">Términos de uso</Link> y la <Link to="/privacy" className="underline">Política de privacidad</Link>.</p>
      </div>
    </main>
  </div>;
}
