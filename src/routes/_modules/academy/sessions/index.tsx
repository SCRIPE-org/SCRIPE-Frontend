import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
