import { createFileRoute } from "@tanstack/react-router";
import { apiKeyHead } from "./-head";
import { useApiKeyHead } from "./-useApiKeyHead";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ApiKeysView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/apikeys/")({
  component: ApiKeysPage,
  head: () => apiKeyHead("list"),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ApiKeysPage() {
  useApiKeyHead("list");
  return (
    <ModuleErrorBoundary moduleName="apikeys.title">
      <ApiKeysView />
    </ModuleErrorBoundary>
  );
}
