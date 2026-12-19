import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CommissionDashboardView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/commissions")({
  component: CommissionsPage,
  head: () =>
    routeHead({
      title: "Commission Dashboard",
      description: "Platform-wide commission revenue analytics and per-tenant breakdown",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CommissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissions.title">
      <CommissionDashboardView />
    </ModuleErrorBoundary>
  );
}
