import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { SessionsListView } from "@modules/academy/sessions";

export const Route = createFileRoute("/_modules/academy/sessions/")({
  component: SessionsPage,
  head: () => routeHead({ title: "Academy Training Sessions" }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SessionsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.sessions">
      <SessionsListView />
    </ModuleErrorBoundary>
  );
}
