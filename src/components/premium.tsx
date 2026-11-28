import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Crown, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PAYMENTS_ENABLED, isPremium, premiumFeatures, premiumPlans } from "@/lib/premium";
import { useMealFlow } from "./mealflow-provider";
import { useIsNativeApp } from "@/lib/native";
import { buyPremium, inAppPurchasesEnabled, restorePremium } from "@/lib/purchases";

export function Premium() {
  const { user } = useMealFlow();
  const [plan, setPlan] = useState<(typeof premiumPlans)[number]["id"]>("yearly");
  const active = isPremium(user);
  const fmt = (n: number, c: string) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: c,
      maximumFractionDigits: 0,
    }).format(n);
  const selected = premiumPlans.find((p) => p.id === plan) ?? premiumPlans[1];
  const native = useIsNativeApp();
  const [buying, setBuying] = useState(false);
  // Store apps: never show a button that cannot complete a purchase (App Review 2.1); while
  // payments are off, Premium is free early access for signed-in users.
  const sellable = native ? inAppPurchasesEnabled() : true;

  async function subscribe() {
    if (!user) return;
    if (!PAYMENTS_ENABLED) {
      toast("Payments are being connected. You will be able to subscribe very soon.");
      return;
    }
    if (!native) return;
    setBuying(true);
    try {
      const outcome = await buyPremium(user.id, plan);
      if (outcome === "purchased") toast.success("¡Bienvenido a Premium!");
      else if (outcome === "unavailable")
        toast.error("Este plan no está disponible en la tienda ahora mismo.");
    } catch {
      toast.error("La compra no se completó. No se hizo ningún cobro.");
    } finally {
      setBuying(false);
    }
  }

  async function restore() {
    if (!user) return;
    setBuying(true);
    try {
      toast(
        (await restorePremium(user.id))
          ? "Compras restauradas."
          : "No encontramos compras para restaurar.",
      );
    } catch {
      toast.error("No pudimos restaurar tus compras.");
    } finally {
      setBuying(false);
    }
  }

  return (
    <div className="premium-page">
      <header className="survey-header">
        <Link to="/" className="survey-back" aria-label="Back">
          <ArrowLeft size={20} />
        </Link>
      </header>
      <main className="survey-main">
        <span className="premium-badge">
          <Crown size={16} /> MealFlow Premium
        </span>
        <h1 className="survey-title">Eat better on autopilot.</h1>
        <p className="subtle mt-2 text-[15px]">
          Your plan, your budget and your allergies, turned into a full week of meals that adapts as
          you progress.
        </p>

        {active ? (
          <p className="stat-card mt-7 flex items-center gap-3 font-semibold">
            <Sparkles className="text-primary" /> You are Premium. Thank you for supporting
            MealFlow.
          </p>
        ) : !sellable ? null : (
          <div className="grid grid-cols-1 gap-3 mt-7" role="radiogroup">
            {premiumPlans.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={plan === p.id}
                className={`survey-option ${plan === p.id ? "selected" : ""}`}
                onClick={() => setPlan(p.id)}
              >
                <span className="min-w-0 flex-1 text-left">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block subtle mt-0.5">{p.note}</span>
                </span>
                <span className="text-right">
                  <span className="block font-bold text-lg">{fmt(p.price, p.currency)}</span>
                  <span className="block subtle">per {p.period}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <section className="mt-8 stat-card">
          <div className="premium-row premium-head">
            <span />
            <span>Free</span>
            <span>Premium</span>
          </div>
          {premiumFeatures.map((f) => (
            <div className="premium-row" key={f.title}>
              <span>{f.title}</span>
              <span>
                {typeof f.free === "string" ? (
                  <span className="text-xs font-semibold text-muted-foreground">{f.free}</span>
                ) : f.free ? (
                  <Check size={18} className="text-primary" />
                ) : (
                  <Lock size={15} className="text-muted-foreground" />
                )}
              </span>
              <span>
                <Check size={18} className="text-primary" />
              </span>
            </div>
          ))}
        </section>
        <p className="subtle text-xs mt-5">
          Subscriptions renew automatically until cancelled. You can cancel anytime from your
          account settings.
        </p>

        {native && sellable && user && (
          <Button
            variant="link"
            className="w-full mt-2"
            disabled={buying}
            onClick={() => void restore()}
          >
            Restaurar compras
          </Button>
        )}

        {!active && (
          <div className="survey-footer">
            {user && !sellable ? (
              <p className="stat-card text-center text-sm font-semibold">
                <Sparkles className="inline text-primary mr-2" size={16} />
                Early access: every Premium feature is included free with your account for now.
              </p>
            ) : user ? (
              <Button
                className="w-full h-13 text-[15px] gap-2"
                disabled={buying}
                onClick={() => void subscribe()}
              >
                <Crown size={18} />
                Get Premium · {fmt(selected.price, selected.currency)}/{selected.period}
              </Button>
            ) : (
              <Button asChild className="w-full h-13 text-[15px]">
                <Link to="/login">Sign in to get Premium</Link>
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
