import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { RetentionView } from "@modules/compliance/retention";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/retention")({
  component: ComplianceRetentionPage,
  head: () =>
    routeHead({
      title: "Retention Policies",
      description:
        "Manage data retention policies — configure retention periods, expiry actions, and scheduled execution",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceRetentionPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.retentionTitle">
      <RetentionView />
    </ModuleErrorBoundary>
  );
}
