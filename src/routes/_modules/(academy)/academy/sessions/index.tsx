import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { SessionsListView } from "@modules/academy/sessions";

export const Route = createFileRoute("/_modules/(academy)/academy/sessions/")({
  validateSearch: (search): { groupId?: string } => {
    const value = Array.isArray(search.groupId) ? search.groupId[0] : search.groupId;
    return { groupId: typeof value === "string" && value ? value : undefined };
  },
  component: SessionsPage,
  head: () => routeHead({ title: "Academy Training Sessions" }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SessionsPage() {
  const groupId = Route.useSearch({ select: (search) => search.groupId });
  return (
    <ModuleErrorBoundary moduleName="academy.sessions">
      <SessionsListView key={groupId ?? ""} initialGroupId={groupId} />
    </ModuleErrorBoundary>
  );
}
