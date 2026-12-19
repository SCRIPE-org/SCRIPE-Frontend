import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { DsrView } from "@modules/compliance/dsr";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/dsr/")({
  component: ComplianceDsrPage,
  head: () =>
    routeHead({
      title: "Data Subject Requests",
      description:
        "Manage Data Subject Requests (DSR) — export, erasure, rectification, restriction",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceDsrPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.dsrTitle">
      <DsrView />
    </ModuleErrorBoundary>
  );
}
