import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ReportDetailView } from "@modules/compliance/reports";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/reports/$id")({
  component: ReportDetailPage,
  head: () =>
    routeHead({
      title: "Report Details",
      description: "View compliance report details",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ReportDetailPage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="compliance.reportDetail">
      <ReportDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
