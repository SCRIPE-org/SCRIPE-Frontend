import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/modules/workspace-hrms/hrms/HrmsPage";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(hrms)/hrms/")({
  component: Page,
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
