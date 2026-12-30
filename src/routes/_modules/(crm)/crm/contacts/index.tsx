import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactsView } from "@modules/crm/contacts";

export const Route = createFileRoute("/_modules/(crm)/crm/contacts/")({
  component: CrmContactsPage,
  head: () =>
    routeHead({
      title: "Commercial Contacts | SCRIPE CRM",
      description:
        "Enterprise sports operations CRM directory of commercial contacts, decision makers, and account stakeholders.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmContactsPage() {
  return (
    <ModuleErrorBoundary moduleName="crmContacts.title">
      <ContactsView />
    </ModuleErrorBoundary>
  );
}
