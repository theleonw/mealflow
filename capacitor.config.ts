import type { CapacitorConfig } from "@capacitor/cli";

// The store apps bundle the web app built by `bun run build:native` (.output/public), which
// App Store review expects (guideline 4.2) and which makes the app open without waiting for
// the website. Login and data go straight to Lovable Cloud (Supabase); AI Chef, photo scan and
// account deletion call the published site's server functions (see src/lib/native.ts).
//
// For quick testing against a live site instead, run with CAP_SERVER_URL=https://… set.
const liveUrl = process.env["CAP_SERVER_URL"];

const config: CapacitorConfig = {
  appId: "app.mealflow.mobile",
  appName: "MealFlow",
  webDir: ".output/public",
  ...(liveUrl ? { server: { url: liveUrl, cleartext: false } } : {}),
  ios: { contentInset: "never", limitsNavigationsToAppBoundDomains: false },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#1f5e3b",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_mealflow",
      iconColor: "#1f5e3b",
    },
  },
};

export default config;
