import { createFileRoute } from "@tanstack/react-router";
import { apiKeyHead } from "./-head";
import { useApiKeyHead } from "./-useApiKeyHead";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ApiKeyEditView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/apikeys/$id_/edit")({
  component: ApiKeyEditPage,
  head: () => apiKeyHead("edit"),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ApiKeyEditPage() {
  useApiKeyHead("edit");
  return (
    <div className="flex h-full w-full flex-col">
      <ModuleErrorBoundary moduleName="apikeys.flagship.edit.title">
        <ApiKeyEditView />
      </ModuleErrorBoundary>
    </div>
  );
}
