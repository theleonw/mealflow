/** Dark mode and "intro already seen", remembered on this device. */
export const THEME_KEY = "mealflow-theme";
export const INTRO_KEY = "mealflow-intro-seen";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: keep the choice for this visit only */
  }
}

export function isDark() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}
export function setDark(dark: boolean) {
  setTheme(dark ? "dark" : "light");
}

export type Theme = "light" | "dark" | "system";
export function getTheme(): Theme {
  const t = read(THEME_KEY);
  return t === "dark" || t === "system" ? t : "light";
}
/** Light, dark, or follow the phone. */
export function setTheme(theme: Theme) {
  write(THEME_KEY, theme);
  const dark =
    theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function introSeen() {
  return read(INTRO_KEY) === "1";
}
export function markIntroSeen() {
  write(INTRO_KEY, "1");
  document.documentElement.classList.add("intro-seen");
}
export function replayIntro() {
  try {
    localStorage.removeItem(INTRO_KEY);
  } catch {
    /* ignore */
  }
  document.documentElement.classList.remove("intro-seen");
}

/**
 * Runs in <head> before the first paint, so returning visitors never see a flash of the
 * intro or of the light theme.
 */
export const bootScript = `try{var d=document.documentElement;if(localStorage.getItem("${INTRO_KEY}")==="1")d.classList.add("intro-seen");var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");}catch(e){}`;
