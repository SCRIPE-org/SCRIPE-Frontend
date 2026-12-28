import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { DsrDetailView } from "@modules/compliance/dsr";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/dsr/$id")({
  component: DsrDetailPage,
  head: () =>
    routeHead({
      title: "DSR Details",
      description: "View and process Data Subject Request details",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DsrDetailPage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="compliance.dsrDetailTitle">
      <DsrDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
