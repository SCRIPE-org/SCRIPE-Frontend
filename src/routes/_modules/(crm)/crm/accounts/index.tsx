import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/accounts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountsView } from "@modules/crm/accounts";

export const Route = createFileRoute("/_modules/(crm)/crm/accounts/")({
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
