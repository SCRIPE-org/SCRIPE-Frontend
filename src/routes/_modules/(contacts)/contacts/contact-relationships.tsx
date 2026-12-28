import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * ContactRelationship Page
 *
 * TanStack route that imports and renders the ContactRelationship list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactRelationshipListView } from "@modules/contacts/contact-relationship/src/presentation/views/ContactRelationshipListView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/contact-relationships")({
  component: ContactRelationshipsPage,
  head: () =>
    routeHead({
      title: "Contact Relationships",
      description: "Manage Contact Relationships",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactRelationshipsPage() {
  return (
    <ModuleErrorBoundary moduleName="contactRelationship.title">
      <ContactRelationshipListView />
    </ModuleErrorBoundary>
  );
}
