import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/accounts/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountsView } from "@modules/crm/accounts";

export const Route = createFileRoute("/_modules/crm/accounts/")({
  component: CrmAccountsPage,
  head: () =>
    routeHead({
      title: "Commercial Accounts 360 | SCRIPE CRM",
      description:
        "Enterprise sports operations CRM commercial account directory and 360 stakeholder intelligence.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmAccountsPage() {
  return (
    <ModuleErrorBoundary moduleName="crmAccounts.title">
      <AccountsView />
    </ModuleErrorBoundary>
  );
}
