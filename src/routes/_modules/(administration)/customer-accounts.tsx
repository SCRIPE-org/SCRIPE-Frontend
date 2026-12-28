import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CustomerAccountsView } from "@modules/identity/customer-accounts/src/presentation/views/CustomerAccountsView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/customer-accounts")({
  component: CustomerAccountsPage,
  head: () =>
    routeHead({
      title: "Customer accounts",
      description: "Manage customer accounts and their access within tenants",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CustomerAccountsPage() {
  return (
    <ModuleErrorBoundary moduleName="customerAccounts.title">
      <CustomerAccountsView />
    </ModuleErrorBoundary>
  );
}
