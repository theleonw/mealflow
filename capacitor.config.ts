import type { CapacitorConfig } from "@capacitor/cli";

// The native shell loads the published MealFlow site, so server features (AI Chef, login) keep working.
const config: CapacitorConfig = {
  appId: "app.mealflow.mobile",
  appName: "MealFlow",
  webDir: "public",
  server: {
    url: "https://id-preview--4e7d1c95-a189-4fd4-b6af-d2628a7e4fbc.lovable.app",
    cleartext: false,
  },
  plugins: { SplashScreen: { launchShowDuration: 1200, backgroundColor: "#1f5e3b" } },
};

export default config;
