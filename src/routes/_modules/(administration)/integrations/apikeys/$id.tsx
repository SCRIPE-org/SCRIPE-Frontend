import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ApiKeyDetailView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/apikeys/$id")({
  component: ApiKeyDetailPage,
  head: () =>
    routeHead({
      title: "API Key Details",
      description: "View API key details, usage, and security settings",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ApiKeyDetailPage() {
  return (
    <div className="flex h-full w-full flex-col">
      <ModuleErrorBoundary moduleName="apikeys.detailTitle">
        <ApiKeyDetailView />
      </ModuleErrorBoundary>
    </div>
  );
}
