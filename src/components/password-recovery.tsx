import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Leaf, Lock, ShieldCheck, ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function PasswordRecovery() {
  const [valid, setValid] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    // Capture the recovery marker before the auth client consumes the hash.
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const verify = async () => {
      const { data, error: authError } = await supabase.auth.getUser();
      setValid(Boolean(data.user) && !authError);
      setChecking(false);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") setTimeout(() => void verify(), 0);
    });
    if (recovery) void verify();
    else setChecking(false);
    return () => subscription.unsubscribe();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) { setError("Las contraseñas no coinciden."); return; }
    setBusy(true); setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(updateError.message);
    else setDone(true);
  }
  return <main className="min-h-dvh bg-background px-6 py-12 flex flex-col items-center justify-center">
    <Link to="/" className="brand mb-10"><Leaf/>mealflow<span className="text-fresh">.</span></Link>
    <div className="auth-card">
      <span className="auth-badge mb-5"><ShieldCheck/></span>
      <h1 className="auth-title">{done ? "Contraseña actualizada." : "Un nuevo comienzo."}</h1>
      {checking ? <p role="status" className="subtle mt-4">Verificando tu enlace…</p> : done ? <><p className="subtle mt-4">Tu nueva contraseña ya está guardada.</p><Button asChild className="w-full h-12 mt-6"><Link to="/">Volver a MealFlow <ArrowRight/></Link></Button></> : !valid ? <><p role="alert" className="subtle mt-4">Abre el enlace que enviamos a tu correo. Si venció, solicita uno nuevo desde el acceso.</p><Button asChild className="w-full h-12 mt-6"><Link to="/login">Volver al acceso <ArrowRight/></Link></Button></> : <form onSubmit={submit} className="grid gap-4 mt-6">
        <p className="subtle">Elige una nueva contraseña para tu cuenta.</p>
        <label className="auth-field"><span>Nueva contraseña</span><div><Lock size={18}/><input name="password" type="password" minLength={8} required autoComplete="new-password" disabled={busy}/></div></label>
        <label className="auth-field"><span>Repite la contraseña</span><div><Lock size={18}/><input name="confirm" type="password" minLength={8} required autoComplete="new-password" disabled={busy}/></div></label>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <Button disabled={busy} className="h-12">{busy ? <LoaderCircle className="animate-spin"/> : <Lock/>}Guardar contraseña</Button>
      </form>}
    </div>
  </main>;
}