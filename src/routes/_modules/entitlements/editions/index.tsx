import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionsView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/")({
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
