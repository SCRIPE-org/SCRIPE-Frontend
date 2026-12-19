import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { RecycleBinView } from "@modules/ecosystem/recycle-bin";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/recycle-bin")({
  component: RecycleBinPage,
  head: () =>
    routeHead({
      title: "Recycle Bin",
      description: "View and restore recently soft-deleted items",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RecycleBinPage() {
  return (
    <ModuleErrorBoundary moduleName="recycleBin.title">
      <RecycleBinView />
    </ModuleErrorBoundary>
  );
}
