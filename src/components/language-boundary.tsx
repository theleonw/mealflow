import { Fragment, useEffect, type ReactNode } from "react";
import { preferredLang, setLang, useLang } from "@/lib/i18n";

/** Applies the saved language after the page loads and redraws the app when it changes. */
export function LanguageBoundary({ children }: { children: ReactNode }) {
  const lang = useLang();
  useEffect(() => setLang(preferredLang(), false), []);
  return <Fragment key={lang}>{children}</Fragment>;
}
