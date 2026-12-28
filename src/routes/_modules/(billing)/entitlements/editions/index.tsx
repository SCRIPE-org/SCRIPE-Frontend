import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionsView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/editions/")({
  component: EditionsPage,
  head: () =>
    routeHead({
      title: "Editions",
      description: "Manage subscription editions and plans",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.title">
      <EditionsView />
    </ModuleErrorBoundary>
  );
}
