import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/pantry")({
  head: () => ({
    meta: [
      { title: "Pantry — MealFlow" },
      { name: "description", content: "Track pantry items and expiration dates." },
      { property: "og:title", content: "Pantry — MealFlow" },
      { property: "og:description", content: "Track pantry items and expiration dates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Pantry" />,
});
