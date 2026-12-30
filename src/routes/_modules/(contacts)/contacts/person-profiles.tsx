import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * ContactPerson Page
 *
 * TanStack route that imports and renders the ContactPerson list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PersonProfileListView } from "@modules/contacts/person-profile/src/presentation/views/PersonProfileListView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/person-profiles")({
  component: ContactPeoplePage,
  head: () =>
    routeHead({
      title: "Person Profiles",
      description: "Manage Person Profiles",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactPeoplePage() {
  return (
    <ModuleErrorBoundary moduleName="personProfile.title">
      <PersonProfileListView />
    </ModuleErrorBoundary>
  );
}
