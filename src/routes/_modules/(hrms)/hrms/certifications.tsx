import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Certification Page
 *
 * TanStack route that imports and renders the Certification list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CertificationListView } from "@modules/hrms/certification/src/presentation/views/CertificationListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/certifications")({
  component: CertificationsPage,
  head: () =>
    routeHead({
      title: "Certifications",
      description: "Manage Certifications",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CertificationsPage() {
  return (
    <ModuleErrorBoundary moduleName="certification.title">
      <CertificationListView />
    </ModuleErrorBoundary>
  );
}
