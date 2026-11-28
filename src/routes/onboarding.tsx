import { createFileRoute } from "@tanstack/react-router";
import { Onboarding } from "@/components/onboarding";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Your nutrition plan — MealFlow" },
      {
        name: "description",
        content:
          "Answer a few questions and get a nutrition plan that fits your goal, allergies and budget.",
      },
      { property: "og:title", content: "Your nutrition plan — MealFlow" },
      {
        property: "og:description",
        content:
          "Answer a few questions and get a nutrition plan that fits your goal, allergies and budget.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Onboarding,
});
