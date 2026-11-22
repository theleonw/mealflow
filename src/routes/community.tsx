import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Community — MealFlow" },
      { name: "description", content: "Share recipes and food inspiration." },
      { property: "og:title", content: "Community — MealFlow" },
      { property: "og:description", content: "Share recipes and food inspiration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Community" />,
});
