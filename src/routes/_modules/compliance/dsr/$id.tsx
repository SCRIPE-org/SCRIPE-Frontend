import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { DsrDetailView } from "@modules/compliance/dsr";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/dsr/$id")({
  component: DsrDetailPage,
  head: () =>
    routeHead({
      title: "DSR Details",
      description: "View and process Data Subject Request details",
    }),
  pendingComponent: Loading,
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
