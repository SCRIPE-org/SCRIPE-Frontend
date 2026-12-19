import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/accounts/[id]/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountDetailView } from "@modules/crm/accounts";

export const Route = createFileRoute("/_modules/crm/accounts/$id")({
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
