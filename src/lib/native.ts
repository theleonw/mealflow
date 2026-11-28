import { useSyncExternalStore } from "react";
import { Capacitor } from "@capacitor/core";

// The store apps bundle the web app (see `bun run build:native`), but server functions
// (AI Chef, photo scan, account deletion) still run on the published MealFlow site. Set
// VITE_NATIVE_API_ORIGIN to the published domain before a store build; the default is the
// Lovable site the app used before it was bundled.
const DEFAULT_API_ORIGIN = "https://id-preview--4e7d1c95-a189-4fd4-b6af-d2628a7e4fbc.lovable.app";

export const NATIVE_API_ORIGIN = (
  (import.meta.env["VITE_NATIVE_API_ORIGIN"] as string | undefined) || DEFAULT_API_ORIGIN
).replace(/\/+$/, "");

/** True inside the iOS/Android app, false on the website and during SSR. */
export function isNativeApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

export function nativePlatform(): "ios" | "android" | "web" {
  if (typeof window === "undefined") return "web";
  return Capacitor.getPlatform() as "ios" | "android" | "web";
}

/**
 * Public web address for links that leave the app, such as the ones in confirmation and
 * password-reset emails: inside the app window.location.origin is capacitor://localhost,
 * which an email client cannot open.
 */
export function publicWebOrigin(): string {
  if (isNativeApp()) return NATIVE_API_ORIGIN;
  return typeof window === "undefined" ? NATIVE_API_ORIGIN : window.location.origin;
}

/**
 * Sends server function calls from the store apps to the published site.
 *
 * Inside the app they go through the phone's own HTTP stack (CapacitorHttp), not the web view's
 * fetch: no CORS preflight that a host, proxy or redirect can break ("Failed to fetch"). The app
 * origin is sent as Origin so the CSRF check in src/start.ts still applies, and only JSON is
 * accepted so the response never needs streaming.
 */
export const serverFnFetch: typeof fetch = async (input, init) => {
  if (!(isNativeApp() && typeof input === "string" && input.startsWith("/")))
    return fetch(input, init);
  const { CapacitorHttp } = await import("@capacitor/core");
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((value, key) => (headers[key] = value));
  headers["accept"] = "application/json";
  headers["origin"] = window.location.origin;
  if (init?.body != null && typeof init.body !== "string") {
    throw new Error("Unsupported request body in the MealFlow app");
  }
  const res = await CapacitorHttp.request({
    url: NATIVE_API_ORIGIN + input,
    method: init?.method ?? "GET",
    headers,
    // Sent as a JSON object: native JSON bodies given as strings can be double-encoded.
    ...(typeof init?.body === "string" ? { data: JSON.parse(init.body) as unknown } : {}),
    responseType: "text",
    connectTimeout: 30_000,
    readTimeout: 120_000,
  });
  const body = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
  return new Response(res.status === 204 ? null : body, {
    status: res.status,
    headers: res.headers,
  });
};

const noSubscribe = () => () => undefined;

/**
 * isNativeApp() for rendering: false while hydrating (the prerendered page is built without
 * Capacitor), then the real value, so the first client render matches the HTML.
 */
export function useIsNativeApp(): boolean {
  return useSyncExternalStore(noSubscribe, isNativeApp, () => false);
}
