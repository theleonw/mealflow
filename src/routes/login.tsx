import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/auth-screen";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — MealFlow" },
      { name: "description", content: "Sign in or create your MealFlow account." },
      { property: "og:title", content: "Sign in — MealFlow" },
      { property: "og:description", content: "Sign in or create your MealFlow account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthScreen,
});
