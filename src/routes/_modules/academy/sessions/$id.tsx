import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { SessionDetailView } from "@modules/academy/sessions";

export const Route = createFileRoute("/_modules/academy/sessions/$id")({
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
