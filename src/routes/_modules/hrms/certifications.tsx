import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Certification Page
 *
 * Server component that imports and renders the Certification list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CertificationListView } from "@modules/hrms/certification/src/presentation/views/CertificationListView";

export const Route = createFileRoute("/_modules/hrms/certifications")({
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
