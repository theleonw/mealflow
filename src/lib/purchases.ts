// In-app purchases for the store apps, through RevenueCat. Prepared but OFF: nothing here runs
// until PAYMENTS_ENABLED is true in src/lib/premium.ts AND the RevenueCat public SDK key for the
// platform is set at build time (VITE_REVENUECAT_IOS_KEY / VITE_REVENUECAT_ANDROID_KEY).
//
// Apple and Google require digital subscriptions bought inside the app to go through their
// stores, so on iOS/Android Premium is sold here; the website can use another provider.
// Premium is granted by the "premium" entitlement in RevenueCat. To unlock it on every device,
// a RevenueCat webhook should set app_metadata.premium_until on the server (see the guide in
// docs/publicar-en-tiendas.md).
import type { PurchasesPackage } from "@revenuecat/purchases-capacitor";
import { PAYMENTS_ENABLED } from "./premium";
import { isNativeApp, nativePlatform } from "./native";

export const PREMIUM_ENTITLEMENT = "premium";

function sdkKey(): string | undefined {
  const platform = nativePlatform();
  if (platform === "ios") return import.meta.env["VITE_REVENUECAT_IOS_KEY"] as string | undefined;
  if (platform === "android")
    return import.meta.env["VITE_REVENUECAT_ANDROID_KEY"] as string | undefined;
  return undefined;
}

/** True only in the store apps, with payments switched on and a RevenueCat key configured. */
export function inAppPurchasesEnabled(): boolean {
  return PAYMENTS_ENABLED && isNativeApp() && !!sdkKey();
}

let configured: Promise<typeof import("@revenuecat/purchases-capacitor").Purchases> | null = null;

async function purchases(userId: string) {
  if (!inAppPurchasesEnabled()) throw new Error("In-app purchases are not enabled");
  configured ??= (async () => {
    const { Purchases } = await import("@revenuecat/purchases-capacitor");
    await Purchases.configure({ apiKey: sdkKey()!, appUserID: userId });
    return Purchases;
  })();
  const sdk = await configured;
  await sdk.logIn({ appUserID: userId });
  return sdk;
}

/** Store packages for the plans in premiumPlans ("monthly" / "yearly"), from the current RevenueCat offering. */
export async function premiumPackages(
  userId: string,
): Promise<Record<"monthly" | "yearly", PurchasesPackage | undefined>> {
  const sdk = await purchases(userId);
  const { current } = await sdk.getOfferings();
  return { monthly: current?.monthly ?? undefined, yearly: current?.annual ?? undefined };
}

export type PurchaseOutcome = "purchased" | "cancelled" | "unavailable";

export async function buyPremium(
  userId: string,
  plan: "monthly" | "yearly",
): Promise<PurchaseOutcome> {
  const sdk = await purchases(userId);
  const pkg = (await premiumPackages(userId))[plan];
  if (!pkg) return "unavailable";
  try {
    const { customerInfo } = await sdk.purchasePackage({ aPackage: pkg });
    return customerInfo.entitlements.active[PREMIUM_ENTITLEMENT] ? "purchased" : "unavailable";
  } catch (error) {
    if ((error as { userCancelled?: boolean }).userCancelled) return "cancelled";
    throw error;
  }
}

/** Apple requires a "Restore purchases" button wherever subscriptions are sold. */
export async function restorePremium(userId: string): Promise<boolean> {
  const sdk = await purchases(userId);
  const { customerInfo } = await sdk.restorePurchases();
  return !!customerInfo.entitlements.active[PREMIUM_ENTITLEMENT];
}
