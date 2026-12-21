import { createFileRoute, notFound } from "@tanstack/react-router";
import Page from "@/shell/dev-poc/skeleton-poc/SkeletonPocPage";
import { routeHead } from "@/shell/route-head";

export const Route = createFileRoute("/skeleton-poc/")({
  component: Page,
  beforeLoad: () => {
    if (import.meta.env.PROD) throw notFound();
  },
  head: () =>
    routeHead({
      title: "Skeleton Library Bakeoff PoC",
      description: "Isolated empirical skeleton bakeoff harness for UX-DEC-01.",
    }),
});
