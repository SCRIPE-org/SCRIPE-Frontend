import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ApiKeysView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/integrations/apikeys/")({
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
