import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/contacts/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactsView } from "@modules/crm/contacts";

export const Route = createFileRoute("/_modules/crm/contacts/")({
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
