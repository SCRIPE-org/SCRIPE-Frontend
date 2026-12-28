import { createFileRoute, Outlet } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/my-submissions")({
  component: Outlet,
  head: () =>
    routeHead({
      title: "My Submissions | Marketplace",
      description: "Manage your app submissions and reviews.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
