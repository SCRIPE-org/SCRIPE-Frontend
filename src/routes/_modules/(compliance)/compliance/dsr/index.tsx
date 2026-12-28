import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { DsrView } from "@modules/compliance/dsr";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/dsr/")({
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
