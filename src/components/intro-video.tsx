import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Leaf, ScanLine, Sparkles } from "lucide-react";
import { useMealFlow } from "./mealflow-provider";
import { introSeen, markIntroSeen } from "@/lib/appearance";

import { t } from "@/lib/i18n";
/**
 * Welcome film: a short motion-graphics intro drawn in code (SVG + CSS), so it is crisp on
 * every screen, weighs almost nothing and plays offline inside the phone apps.
 * Shown once per device; "Watch intro" in the menu plays it again.
 */
const scenes = [
  { ms: 2600, el: <SceneLogo /> },
  { ms: 3000, el: <ScenePlan /> },
  { ms: 3000, el: <SceneScan /> },
  { ms: 3000, el: <SceneMacros /> },
];
/** Links people open straight from an email or a store listing skip the intro. */
const skipOn = ["/reset-password", "/privacy", "/terms"];

export function IntroVideo() {
  const path = useLocation().pathname;
  const navigate = useNavigate();
  const { user, ready } = useMealFlow();
  const [show, setShow] = useState(true),
    [scene, setScene] = useState(0);
  const end = scene >= scenes.length;

  useEffect(() => {
    if (introSeen() || skipOn.includes(path)) setShow(false);
    else if (matchMedia("(prefers-reduced-motion: reduce)").matches) setScene(scenes.length);
    // Only decide on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!show || end) return;
    const id = setTimeout(() => setScene((s) => s + 1), scenes[scene]!.ms);
    return () => clearTimeout(id);
  }, [show, scene, end]);
  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);

  if (!show) return null;
  function finish(to?: "/login") {
    markIntroSeen();
    setShow(false);
    if (to) void navigate({ to });
  }
  const start = () => finish(ready && user ? undefined : "/login");

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label={t("Welcome to MealFlow")}>
      <div className="intro-bg" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <div className="intro-top">
        <div className="intro-bars" aria-hidden>
          {scenes.map((s, i) => (
            <span key={i}>
              <i
                className={i < scene ? "done" : i === scene ? "run" : ""}
                style={{ animationDuration: `${s.ms}ms` }}
              />
            </span>
          ))}
        </div>
        {!end && (
          <button type="button" className="intro-skip" onClick={() => setScene(scenes.length)}>
            {t("Skip")}
          </button>
        )}
      </div>

      {end ? (
        <div className="intro-stage intro-end" key="end">
          <div className="intro-logo">
            <Leaf size={34} />
          </div>
          <h1 className="intro-word">
            {t("mealflow")}
            <span>.</span>
          </h1>
          <p className="intro-lead">
            {t("Eat better. Spend less.")}
            <br />
            {t("Without a second thought.")}
          </p>
          <div className="intro-cta">
            <button type="button" className="intro-primary" onClick={start}>
              {t("Get started")} <ArrowRight size={18} />
            </button>
            <button type="button" className="intro-secondary" onClick={() => finish()}>
              {t("Explore first")}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="intro-stage"
          key={scene}
          onClick={() => setScene((s) => s + 1)}
          aria-label={t("Next")}
        >
          {scenes[scene]!.el}
        </button>
      )}
    </div>
  );
}

function Caption({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="intro-caption">
      <span className="intro-kicker">{kicker}</span>
      <h2>{title}</h2>
    </div>
  );
}

function SceneLogo() {
  return (
    <div className="scene scene-logo">
      <svg viewBox="0 0 120 120" className="intro-leaf" aria-hidden>
        <circle cx="60" cy="60" r="54" className="leaf-ring" />
        <path
          d="M84 34C52 34 36 52 36 74c0 6 2 10 4 12 6-22 20-34 36-40-14 8-26 22-30 42 4 2 8 3 12 3 26 0 30-28 26-57z"
          className="leaf-path"
        />
      </svg>
      <h1 className="intro-word">
        {"mealflow".split("").map((c, i) => (
          <span key={i} style={{ animationDelay: `${700 + i * 55}ms` }}>
            {c}
          </span>
        ))}
        <span className="dot">.</span>
      </h1>
      <p className="intro-tag">{t("Your food, in flow.")}</p>
    </div>
  );
}

const week = ["L", "M", "X", "J", "V", "S", "D"];
const dishes = ["🥗", "🍳", "🍝", "🐟", "🌮", "🥑", "🍲"];
function ScenePlan() {
  return (
    <div className="scene">
      <div className="plan-board" aria-hidden>
        {week.map((d, i) => (
          <div key={d} className="plan-day" style={{ animationDelay: `${i * 70}ms` }}>
            <small>{d}</small>
            <span className="plan-dish" style={{ animationDelay: `${600 + i * 120}ms` }}>
              {dishes[i]}
            </span>
          </div>
        ))}
        <div className="plan-list" style={{ animationDelay: "1500ms" }}>
          <span>
            <i />
            {t("Shopping list ready")}
          </span>
          <strong>{t("12 items")}</strong>
        </div>
      </div>
      <Caption kicker="Planner" title={t("Your week, planned in seconds.")} />
    </div>
  );
}

function SceneScan() {
  return (
    <div className="scene">
      <div className="scan-plate" aria-hidden>
        <div className="plate">
          <span className="food f1" />
          <span className="food f2" />
          <span className="food f3" />
          <span className="food f4" />
        </div>
        <div className="scan-frame">
          <i />
          <i />
          <i />
          <i />
          <span className="scan-line" />
        </div>
        <div className="scan-tag t1">
          <Sparkles size={13} />
          {t("520 kcal")}
        </div>
        <div className="scan-tag t2">{t("Protein 32 g")}</div>
        <div className="scan-icon">
          <ScanLine size={18} />
        </div>
      </div>
      <Caption kicker="Foto con IA" title={t("Take a photo. AI counts the calories.")} />
    </div>
  );
}

const rings = [
  { r: 62, pct: 0.78, cls: "r1" },
  { r: 48, pct: 0.64, cls: "r2" },
  { r: 34, pct: 0.86, cls: "r3" },
];
function SceneMacros() {
  return (
    <div className="scene">
      <div className="macro-rings" aria-hidden>
        <svg viewBox="0 0 150 150">
          {rings.map((x) => {
            const c = 2 * Math.PI * x.r;
            return (
              <g key={x.r}>
                <circle cx="75" cy="75" r={x.r} className="ring-track" />
                <circle
                  cx="75"
                  cy="75"
                  r={x.r}
                  className={`ring ${x.cls}`}
                  style={{
                    strokeDasharray: c,
                    ["--off" as string]: c * (1 - x.pct),
                    strokeDashoffset: c,
                  }}
                />
              </g>
            );
          })}
        </svg>
        <div className="macro-center">
          <strong>1.840</strong>
          <small>{t("kcal today")}</small>
        </div>
        <div className="macro-legend">
          <span>
            <i className="r1" />
            {t("Protein")}
          </span>
          <span>
            <i className="r2" />
            {t("Carbs")}
          </span>
          <span>
            <i className="r3" />
            {t("Fat")}
          </span>
        </div>
      </div>
      <Caption kicker="Tracker" title={t("Your macros, clear every day.")} />
    </div>
  );
}
