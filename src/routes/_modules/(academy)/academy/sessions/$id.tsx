import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { SessionDetailView } from "@modules/academy/sessions";

export const Route = createFileRoute("/_modules/(academy)/academy/sessions/$id")({
  component: SessionPage,
  head: () => routeHead({ title: "Academy Session Details" }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SessionPage() {
  const params = Route.useParams();
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="academy.sessions.detail">
      <SessionDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
