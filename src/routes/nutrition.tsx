import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/nutrition")({
  head: () => ({
    meta: [
      { title: "Nutrition — MealFlow" },
      { name: "description", content: "Log calories, macros and hydration." },
      { property: "og:title", content: "Nutrition — MealFlow" },
      { property: "og:description", content: "Log calories, macros and hydration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Nutrition" />,
});
