import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Contacts Overview Page (/contacts)
 *
 * TanStack route that imports and renders the ContactsOverviewView workspace.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactsOverviewView } from "@modules/contacts/contact/src/presentation/views/ContactsOverviewView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/")({
  component: ContactsOverviewPage,
  head: () =>
    routeHead({
      title: "Contacts Overview",
      description: "Operational overview of people, organizations, and contact health",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactsOverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="contact.overview.title">
      <ContactsOverviewView />
    </ModuleErrorBoundary>
  );
}
