import { useSyncExternalStore } from "react";
import { es } from "./es";
import { libraryEs } from "../library";

// Recipe library texts carry their own Spanish; the hand-written dictionary wins on overlap.
for (const [en, sp] of Object.entries(libraryEs)) if (!(en in es)) es[en] = sp;

/**
 * Two languages: English (United States) and Spanish (Latin America).
 * Text in the code is written in English and wrapped in t(); es.ts holds the Spanish.
 * Anything missing from es.ts simply shows in English. src/test/i18n.test.ts checks that every
 * wrapped text in the app has a Spanish version.
 */
export type Lang = "en" | "es";
export const LANG_KEY = "mealflow-lang";
export const languages: { id: Lang; label: string; region: string }[] = [
  { id: "en", label: "English", region: "United States" },
  { id: "es", label: "Español", region: "Latinoamérica" },
];

let current: Lang = "en";
const listeners = new Set<() => void>();

/** Translate a piece of English UI text. `{name}` placeholders are filled from `vars`. */
export function t(text: string, vars?: Record<string, string | number>): string {
  let out = current === "es" ? (es[text] ?? text) : text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return out;
}

/** Marks English text kept in a list or constant; translate it with t() where it is shown. */
export const tk = (text: string) => text;

export function getLang(): Lang {
  return current;
}
/** BCP 47 locale for dates and numbers. */
export function locale(lang: Lang = current): string {
  return lang === "es" ? "es-419" : "en-US";
}

/** The saved choice, or the phone's language the first time. */
export function preferredLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch {
    /* storage unavailable */
  }
  return typeof navigator !== "undefined" && /^es\b/i.test(navigator.language) ? "es" : "en";
}

export function setLang(lang: Lang, remember = true) {
  if (remember)
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* keep it for this visit */
    }
  if (typeof document !== "undefined") document.documentElement.lang = locale(lang);
  if (lang === current) return;
  current = lang;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
/** Re-renders when the language changes. The server and first paint use English. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => "en");
}
