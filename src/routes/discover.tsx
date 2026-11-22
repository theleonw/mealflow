import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover — MealFlow" },
      { name: "description", content: "Discover fresh recipes for everyday life." },
      { property: "og:title", content: "Discover — MealFlow" },
      { property: "og:description", content: "Discover fresh recipes for everyday life." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Discover" />,
});
