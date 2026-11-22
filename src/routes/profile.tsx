import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/mealflow-workspace";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — MealFlow" },
      { name: "description", content: "Your account, diet profile and allergies." },
      { property: "og:title", content: "Profile — MealFlow" },
      { property: "og:description", content: "Your account, diet profile and allergies." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Workspace section="Profile" />,
});
