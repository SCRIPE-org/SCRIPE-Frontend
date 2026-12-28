import { createFileRoute, Outlet } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/my-earnings")({
  component: Outlet,
  head: () =>
    routeHead({
      title: "My Earnings | Marketplace",
      description: "View your sales, payouts, and financial reports.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
