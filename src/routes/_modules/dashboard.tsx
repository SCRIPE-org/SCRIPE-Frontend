import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/shell/modules/workspace-analytics/dashboard/redirect";
import Loading from "@/shell/modules/workspace-analytics/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/dashboard")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
