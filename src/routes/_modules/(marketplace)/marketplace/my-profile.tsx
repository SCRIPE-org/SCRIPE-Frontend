import { createFileRoute, Outlet } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/my-profile")({
  component: Outlet,
  head: () =>
    routeHead({
      title: "My Profile | Marketplace",
      description: "Manage your developer profile and organization details.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
