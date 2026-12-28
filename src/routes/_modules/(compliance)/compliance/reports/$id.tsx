import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ReportDetailView } from "@modules/compliance/reports";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/reports/$id")({
  component: ReportDetailPage,
  head: () =>
    routeHead({
      title: "Report Details",
      description: "View compliance report details",
    }),
  pendingComponent: DetailRecordPending,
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
