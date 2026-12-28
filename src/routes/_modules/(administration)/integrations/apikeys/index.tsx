import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ApiKeysView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/apikeys/")({
  component: ApiKeysPage,
  head: () =>
    routeHead({
      title: "API Keys",
      description: "Generate and manage API Keys for programmatic integration access",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ApiKeysPage() {
  return (
    <ModuleErrorBoundary moduleName="apikeys.title">
      <ApiKeysView />
    </ModuleErrorBoundary>
  );
}
