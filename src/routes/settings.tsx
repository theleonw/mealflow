import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/settings";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — MealFlow" },
      {
        name: "description",
        content: "Subscription, appearance, language, notifications, privacy and help.",
      },
      { property: "og:title", content: "Settings — MealFlow" },
      {
        property: "og:description",
        content: "Subscription, appearance, language, notifications, privacy and help.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});
