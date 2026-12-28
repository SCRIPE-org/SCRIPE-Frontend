import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/shell/modules/workspace-administration/analytics/dashboard/redirect";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(administration)/dashboard")({
  beforeLoad: redirectPage,
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
