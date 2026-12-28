import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/accounts/detail-id/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountDetailView } from "@modules/crm/accounts";

export const Route = createFileRoute("/_modules/(crm)/crm/accounts/$id")({
  component: CrmAccountDetailPage,
  head: () =>
    routeHead({
      title: "Commercial Account 360 | SCRIPE CRM",
      description:
        "Comprehensive 360 overview of commercial account, active opportunities, and stakeholder contacts.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmAccountDetailPage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="crmAccounts.detail.title">
      <AccountDetailView accountId={id} />
    </ModuleErrorBoundary>
  );
}
