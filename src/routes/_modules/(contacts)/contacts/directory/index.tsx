import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Contacts Directory Page
 *
 * TanStack route that imports and renders the Contact list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactListView } from "@modules/contacts/contact/src/presentation/views/ContactListView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/directory/")({
  component: ContactsDirectoryPage,
  head: () =>
    routeHead({
      title: "Contacts Directory",
      description: "Manage people and organizations in the Contacts directory.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactsDirectoryPage() {
  return (
    <ModuleErrorBoundary moduleName="contact.title">
      <ContactListView />
    </ModuleErrorBoundary>
  );
}
