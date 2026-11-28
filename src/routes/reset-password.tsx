import { createFileRoute } from "@tanstack/react-router";
import { PasswordRecovery } from "@/components/password-recovery";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Recuperar contraseña — MealFlow" },
    { name: "description", content: "Recupera el acceso a tu cuenta de MealFlow con una nueva contraseña." },
    { property: "og:title", content: "Recuperar contraseña — MealFlow" },
    { property: "og:description", content: "Recupera el acceso a tu cuenta de MealFlow con una nueva contraseña." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PasswordRecovery,
});