import { createFileRoute } from "@tanstack/react-router";
import { apiKeyHead } from "./-head";
import { useApiKeyHead } from "./-useApiKeyHead";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ApiKeyDetailView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/apikeys/$id")({
  component: ApiKeyDetailPage,
  head: () => apiKeyHead("detail"),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ApiKeyDetailPage() {
  useApiKeyHead("detail");
  return (
    <div className="flex h-full w-full flex-col">
      <ModuleErrorBoundary moduleName="apikeys.detailTitle">
        <ApiKeyDetailView />
      </ModuleErrorBoundary>
    </div>
  );
}
