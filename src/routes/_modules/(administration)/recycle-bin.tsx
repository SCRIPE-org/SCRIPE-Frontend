import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { RecycleBinView } from "@modules/ecosystem/recycle-bin";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/recycle-bin")({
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
