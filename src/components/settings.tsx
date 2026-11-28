import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  ChevronRight,
  CircleHelp,
  Crown,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LogOut,
  Mail,
  Monitor,
  Moon,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  Sun,
  Target,
  CalendarX,
  UserRound,
  Brain,
  BellRing,
  Volume2,
  Repeat,
} from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { useMealFlow } from "./mealflow-provider";
import { PhoneReminders } from "./phone-reminders";
import { HealthLink } from "./health-link";
import { DeleteAccount } from "./delete-account";
import { ConfirmButton } from "./confirm-button";
import { IntroVideo } from "./intro-video";
import { PAYMENTS_ENABLED, isPremium } from "@/lib/premium";
import { inAppPurchasesEnabled, restorePremium } from "@/lib/purchases";
import { nativePlatform, useIsNativeApp } from "@/lib/native";
import { getTheme, setTheme, replayIntro, type Theme } from "@/lib/appearance";
import { clearGroceries, clearMealPlan } from "@/lib/clear-data";
import { LEGAL_CONTACT_EMAIL } from "@/lib/legal";
import { languages, setLang, t, tk, useLang, locale } from "@/lib/i18n";
import { Slider } from "@/components/ui/slider";
import {
  SOUNDS,
  playSound,
  readSoundSettings,
  writeSoundSettings,
  type SoundSettings,
} from "@/lib/sounds";

const APP_ID = "app.mealflow.mobile";
const storeLinks = {
  ios: "https://apps.apple.com/account/subscriptions",
  android: `https://play.google.com/store/account/subscriptions?package=${APP_ID}`,
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="set-section">
      <h2 className="set-title">{title}</h2>
      <div className="set-card">{children}</div>
    </section>
  );
}

function Row({
  icon,
  label,
  detail,
  to,
  href,
  onClick,
  children,
  danger,
}: {
  icon: ReactNode;
  label: string;
  detail?: ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  children?: ReactNode;
  danger?: boolean;
}) {
  const body = (
    <>
      <span className={`set-icon ${danger ? "danger" : ""}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-medium ${danger ? "text-destructive" : ""}`}>
          {label}
        </span>
        {detail && <span className="block subtle text-[13px] leading-snug mt-0.5">{detail}</span>}
      </span>
      {children ??
        (href ? (
          <ExternalLink size={16} className="text-muted-foreground" />
        ) : to || onClick ? (
          <ChevronRight size={18} className="text-muted-foreground" />
        ) : null)}
    </>
  );
  if (to)
    return (
      <Link to={to} className="set-row">
        {body}
      </Link>
    );
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="set-row">
        {body}
      </a>
    );
  if (onClick)
    return (
      <button type="button" className="set-row" onClick={onClick}>
        {body}
      </button>
    );
  return <div className="set-row">{body}</div>;
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; icon?: ReactNode }[];
}) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? "on" : ""}
          onClick={() => onChange(o.id)}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

const faq = [
  {
    q: tk("How are my calories and macros calculated?"),
    a: tk(
      "From your survey answers (age, height, weight, activity and goal) with the Mifflin-St Jeor formula. Weekly check-ins adjust them as you progress. They are estimates, not medical advice.",
    ),
  },
  {
    q: tk("How do I add my own meal to the planner?"),
    a: tk(
      "Open Meal Planner, pick a day and tap “Add my own meal”. Write what you will eat and, if you know them, the calories and macros.",
    ),
  },
  {
    q: tk("How does the AI photo calorie counter work?"),
    a: tk(
      "In Tracker, tap “Snap my meal” and take a photo. The AI estimates the foods and portions; you can edit everything before saving.",
    ),
  },
  {
    q: tk("How do I cancel my subscription?"),
    a: tk(
      "Subscriptions bought in the app are managed by Apple or Google. Use “Manage or cancel subscription” here; you keep Premium until the end of the period you paid for.",
    ),
  },
  {
    q: tk("Is my data private?"),
    a: tk(
      "Yes. Only you can see your plan, pantry, lists and logs. You can download a copy or delete your account at any time from this page.",
    ),
  },
];

export function Settings() {
  const store = useMealFlow();
  const { user, preferences, refresh } = store;
  const lang = useLang();
  const native = useIsNativeApp();
  const platform = nativePlatform();
  const [theme, setThemeState] = useState<Theme>("light");
  const [intro, setIntro] = useState(0);
  const [learning, setLearning] = useState(false);
  useEffect(() => setThemeState(getTheme()), []);
  useEffect(() => setLearning(!!preferences?.consent_learning), [preferences?.consent_learning]);

  const premium = isPremium(user);
  const until = (user?.app_metadata as { premium_until?: string } | undefined)?.premium_until;
  const planLabel = !user
    ? t("Not signed in")
    : premium
      ? t("Premium · renews or ends on {date}", {
          date: new Date(until!).toLocaleDateString(locale(lang), { dateStyle: "medium" }),
        })
      : PAYMENTS_ENABLED
        ? t("Free plan")
        : t("Early access: every Premium feature is free while payments are being set up.");

  function chooseTheme(next: Theme) {
    setTheme(next);
    setThemeState(next);
  }

  async function saveLearning(on: boolean) {
    if (!user) return;
    setLearning(on);
    const { error } = await supabase
      .from("preferences")
      .upsert({ user_id: user.id, consent_learning: on });
    if (error) {
      setLearning(!on);
      toast.error(t("Could not save. Please try again."));
    } else await refresh();
  }

  async function restore() {
    if (!user) return;
    try {
      toast(
        (await restorePremium(user.id))
          ? t("Purchases restored.")
          : t("We did not find any purchases to restore."),
      );
    } catch {
      toast.error(t("We could not restore your purchases."));
    }
  }

  function exportData() {
    const data = {
      exported_at: new Date().toISOString(),
      account: user ? { email: user.email, id: user.id } : null,
      preferences: store.preferences,
      meal_plan: store.meals,
      nutrition_logs: store.nutrition,
      water_logs: store.water,
      pantry: store.pantry,
      grocery_list: store.groceries,
      expenses: store.expenses,
      saved_recipes: store.saved,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `mealflow-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(t("Your data was downloaded."));
  }

  async function clear(kind: "plan" | "groceries") {
    if (!user) return;
    const { error } =
      kind === "plan" ? await clearMealPlan(user.id) : await clearGroceries(user.id);
    if (error) toast.error(t("Could not delete. Please try again."));
    else {
      await refresh();
      toast.success(kind === "plan" ? t("Meal plan cleared") : t("Shopping list cleared"));
    }
  }

  return (
    <div className="settings">
      <h1 className="page-title">{t("Settings")}</h1>
      <p className="subtle mt-2 mb-6">{t("Your account, your app, your way.")}</p>

      <Section title={t("Account")}>
        {user ? (
          <Row
            icon={<UserRound size={18} />}
            label={user.email ?? t("Your account")}
            detail={t("Name, currency, budget, diet and allergies")}
            to="/profile"
          />
        ) : (
          <Row
            icon={<UserRound size={18} />}
            label={t("Sign in or create account")}
            detail={t("Keep your plan and lists on every device.")}
            to="/login"
          />
        )}
        <Row
          icon={<Target size={18} />}
          label={t("Nutrition goals")}
          detail={
            preferences
              ? t("{kcal} kcal a day · {diet}", {
                  kcal: preferences.calorie_goal,
                  diet: t(preferences.diet),
                })
              : t("Answer the survey to get your targets.")
          }
          to="/onboarding"
        />
      </Section>

      <Section title={t("Subscription")}>
        <Row
          icon={<Crown size={18} />}
          label={premium ? "MealFlow Premium" : t("Your plan")}
          detail={planLabel}
          to="/premium"
        />
        {native && platform !== "web" ? (
          <Row
            icon={<BadgeCheck size={18} />}
            label={t("Manage or cancel subscription")}
            detail={
              platform === "ios"
                ? t("Opens your App Store subscriptions.")
                : t("Opens your Google Play subscriptions.")
            }
            href={storeLinks[platform]}
          />
        ) : (
          <>
            <Row
              icon={<BadgeCheck size={18} />}
              label={t("Cancel on iPhone (App Store)")}
              detail={t("Subscriptions bought in the app are cancelled in the store.")}
              href={storeLinks.ios}
            />
            <Row
              icon={<BadgeCheck size={18} />}
              label={t("Cancel on Android (Google Play)")}
              href={storeLinks.android}
            />
          </>
        )}
        {user && native && inAppPurchasesEnabled() && (
          <Row
            icon={<RotateCcw size={18} />}
            label={t("Restore purchases")}
            onClick={() => void restore()}
          />
        )}
      </Section>

      <Section title={t("Appearance")}>
        <div className="set-row">
          <span className="set-icon">
            <Moon size={18} />
          </span>
          <span className="flex-1 text-[15px] font-medium">{t("Theme")}</span>
        </div>
        <div className="px-4 pb-4">
          <Segmented
            value={theme}
            onChange={chooseTheme}
            options={[
              { id: "light", label: t("Light"), icon: <Sun size={15} /> },
              { id: "dark", label: t("Dark"), icon: <Moon size={15} /> },
              { id: "system", label: t("Automatic"), icon: <Monitor size={15} /> },
            ]}
          />
        </div>
        <div className="set-row">
          <span className="set-icon">
            <Globe size={18} />
          </span>
          <span className="flex-1 text-[15px] font-medium">{t("Language")}</span>
        </div>
        <div className="px-4 pb-4">
          <Segmented
            value={lang}
            onChange={(l) => setLang(l)}
            options={languages.map((l) => ({ id: l.id, label: `${l.label} · ${l.region}` }))}
          />
        </div>
      </Section>

      <TimerSound />

      {native && (
        <section className="set-section">
          <h2 className="set-title">{t("Notifications and health")}</h2>
          <PhoneReminders />
          <HealthLink />
        </section>
      )}

      <Section title={t("Privacy and data")}>
        {user && (
          <Row
            icon={<Brain size={18} />}
            label={t("Personalized suggestions")}
            detail={t("Let MealFlow learn from what you plan and log.")}
          >
            <Switch
              checked={learning}
              onCheckedChange={(on) => void saveLearning(on)}
              aria-label={t("Personalized suggestions")}
            />
          </Row>
        )}
        {user && (
          <Row
            icon={<Download size={18} />}
            label={t("Download my data")}
            detail={t("A copy of everything you saved, as a file.")}
            onClick={exportData}
          />
        )}
        <Row icon={<ShieldCheck size={18} />} label={t("Privacy policy")} to="/privacy" />
        <Row icon={<FileText size={18} />} label={t("Terms of use")} to="/terms" />
      </Section>

      {user && (
        <Section title={t("Clean up")}>
          <div className="set-row">
            <span className="set-icon danger">
              <CalendarX size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{t("Clear meal plan")}</span>
              <span className="block subtle text-[13px]">
                {t("{n} planned meals", { n: store.meals.length })}
              </span>
            </span>
            <ConfirmButton
              title={t("Clear your whole meal plan?")}
              description={t(
                "Every planned meal on every day will be removed. Your recipes and logs stay.",
              )}
              confirm={t("Yes, clear it")}
              disabled={!store.meals.length}
              onConfirm={() => clear("plan")}
              className="text-destructive"
            >
              {t("Clear")}
            </ConfirmButton>
          </div>
          <div className="set-row">
            <span className="set-icon danger">
              <ShoppingBasket size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{t("Clear shopping list")}</span>
              <span className="block subtle text-[13px]">
                {t("{n} items", { n: store.groceries.length })}
              </span>
            </span>
            <ConfirmButton
              title={t("Clear your shopping list?")}
              description={t("Every item on the list will be removed.")}
              confirm={t("Yes, clear it")}
              disabled={!store.groceries.length}
              onConfirm={() => clear("groceries")}
              className="text-destructive"
            >
              {t("Clear")}
            </ConfirmButton>
          </div>
        </Section>
      )}

      <Section title={t("Help")}>
        <Accordion type="single" collapsible className="px-4">
          {faq.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-[15px] text-left">{t(f.q)}</AccordionTrigger>
              <AccordionContent className="subtle text-[14px] leading-relaxed">
                {t(f.a)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <Row
          icon={<Mail size={18} />}
          label={t("Contact support")}
          detail={LEGAL_CONTACT_EMAIL}
          href={`mailto:${LEGAL_CONTACT_EMAIL}?subject=${encodeURIComponent(t("MealFlow help"))}`}
        />
        <Row
          icon={<PlayCircle size={18} />}
          label={t("Watch the intro again")}
          onClick={() => {
            replayIntro();
            setIntro((i) => i + 1);
          }}
        />
        <Row
          icon={<CircleHelp size={18} />}
          label={t("Build my nutrition plan")}
          to="/onboarding"
        />
      </Section>

      {user && (
        <>
          <Section title={t("Session")}>
            <Row
              icon={<LogOut size={18} />}
              label={t("Sign out")}
              onClick={() => void supabase.auth.signOut()}
            />
          </Section>
          <DeleteAccount />
        </>
      )}
      <p className="subtle text-center text-xs mt-10">
        MealFlow · {t("Made for eating well without the stress.")}
      </p>
      {intro > 0 && <IntroVideo key={intro} />}
    </div>
  );
}

/** Settings: the sound the cooking timer plays when it ends. */
function TimerSound() {
  const [sound, setSound] = useState<SoundSettings>({ sound: "chime", volume: 80, repeat: 3 });
  useEffect(() => setSound(readSoundSettings()), []);
  function update(next: SoundSettings, preview = true) {
    setSound(next);
    writeSoundSettings(next);
    if (preview) playSound(next.sound, next.volume, 1);
  }
  return (
    <section className="set-section" id="sound">
      <h2 className="set-title">{t("Timer sound")}</h2>
      <div className="set-card">
        <div className="set-row">
          <span className="set-icon">
            <BellRing size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{t("Alarm sound")}</span>
            <span className="block subtle text-[13px] leading-snug mt-0.5">
              {t("Tap a sound to hear it.")}
            </span>
          </span>
        </div>
        <div className="sound-grid px-4 pb-4" role="radiogroup">
          {SOUNDS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={sound.sound === o.id}
              className={sound.sound === o.id ? "selected" : ""}
              onClick={() => update({ ...sound, sound: o.id })}
            >
              {t(o.name)}
            </button>
          ))}
        </div>
        <div className="set-row">
          <span className="set-icon">
            <Volume2 size={18} />
          </span>
          <span className="flex-1 text-[15px] font-medium">{t("Volume")}</span>
          <span className="subtle text-sm">{sound.volume}%</span>
        </div>
        <div className="px-4 pb-5">
          <Slider
            value={[sound.volume]}
            min={0}
            max={100}
            step={5}
            aria-label={t("Volume")}
            onValueChange={([v]) => update({ ...sound, volume: v ?? 0 }, false)}
            onValueCommit={([v]) => update({ ...sound, volume: v ?? 0 })}
          />
        </div>
        <div className="set-row">
          <span className="set-icon">
            <Repeat size={18} />
          </span>
          <span className="flex-1 text-[15px] font-medium">{t("Repeat")}</span>
        </div>
        <div className="px-4 pb-4">
          <Segmented
            value={String(sound.repeat)}
            onChange={(v) => update({ ...sound, repeat: Number(v) }, false)}
            options={[1, 3, 5, 10].map((n) => ({
              id: String(n),
              label: n === 1 ? t("Once") : t("{n} times", { n }),
            }))}
          />
        </div>
      </div>
      <p className="subtle text-xs mt-2 px-1">
        {t("In the phone app, the timer also sends a notification with your phone's sound if the app is closed.")}
      </p>
    </section>
  );
}
