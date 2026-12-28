import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/contacts/detail-id/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactDetailView } from "@modules/crm/contacts";

export const Route = createFileRoute("/_modules/(crm)/crm/contacts/$id")({
  component: CrmContactDetailPage,
  head: () =>
    routeHead({
      title: "Commercial Contact Context | SCRIPE CRM",
      description:
        "View and manage CRM Contact relationship context, primary account, and linked opportunities.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmContactDetailPage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="crmContacts.detail.title">
      <ContactDetailView contactId={id} />
    </ModuleErrorBoundary>
  );
}
