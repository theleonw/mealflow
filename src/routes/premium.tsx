import { createFileRoute } from "@tanstack/react-router";
import { Premium } from "@/components/premium";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium — MealFlow" },
      { name: "description", content: "MealFlow Premium plans and benefits." },
      { property: "og:title", content: "Premium — MealFlow" },
      { property: "og:description", content: "MealFlow Premium plans and benefits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Premium,
});
