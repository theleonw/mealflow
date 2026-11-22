import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — MealFlow" },
      { name: "description", content: "Your MealFlow reminders and alerts." },
      { property: "og:title", content: "Notifications — MealFlow" },
      { property: "og:description", content: "Your MealFlow reminders and alerts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Notifications" />,
});
