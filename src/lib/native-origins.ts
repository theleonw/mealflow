// Origins of the MealFlow store apps: Capacitor serves the bundled web app from these
// (iOS uses capacitor://localhost, Android https://localhost). Shared by the server (CORS and
// CSRF in src/server.ts and src/start.ts) and the client, so it must stay free of browser-only imports.
export const NATIVE_APP_ORIGINS = ["capacitor://localhost", "https://localhost"] as const;

export function isNativeAppOrigin(origin: string | null | undefined): boolean {
  return !!origin && (NATIVE_APP_ORIGINS as readonly string[]).includes(origin);
}
