import { createFileRoute, redirect } from "@tanstack/react-router";

// The Nutrition page became the Macro Tracker; keep old links working.
export const Route = createFileRoute("/nutrition")({
  beforeLoad: () => {
    throw redirect({ to: "/tracker", replace: true });
  },
});
