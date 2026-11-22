import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/food-scanner")({
  head: () => ({
    meta: [
      { title: "Food Scanner — MealFlow" },
      { name: "description", content: "Scan barcodes to see ingredients, allergens and nutrition." },
      { property: "og:title", content: "Food Scanner — MealFlow" },
      { property: "og:description", content: "Scan barcodes to see ingredients, allergens and nutrition." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Food Scanner" />,
});
