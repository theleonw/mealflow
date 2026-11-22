import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/ai-chef")({
  head: () => ({
    meta: [
      { title: "AI Chef — MealFlow" },
      { name: "description", content: "Ask your AI Chef for recipes from what you have." },
      { property: "og:title", content: "AI Chef — MealFlow" },
      { property: "og:description", content: "Ask your AI Chef for recipes from what you have." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="AI Chef" />,
});
