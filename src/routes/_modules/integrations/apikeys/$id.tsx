import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ApiKeyDetailView } from "@modules/integrations/apikeys";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/integrations/apikeys/$id")({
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
