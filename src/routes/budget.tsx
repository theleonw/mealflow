import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/budget")({
  head: () => ({
    meta: [
      { title: "Budget — MealFlow" },
      { name: "description", content: "Track your weekly food spending." },
      { property: "og:title", content: "Budget — MealFlow" },
      { property: "og:description", content: "Track your weekly food spending." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Budget" />,
});
