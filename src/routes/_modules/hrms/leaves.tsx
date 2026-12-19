import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeaveManagementView } from "@modules/hrms/leaves";

export const Route = createFileRoute("/_modules/hrms/leaves")({
  component: LeavesPage,
  head: () =>
    routeHead({
      title: "Leaves & Holidays | SCRIPE HRMS",
      description:
        "Annual leave balances, statutory entitlements, leave categories, and public holidays",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function LeavesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.leaves">
      <LeaveManagementView />
    </ModuleErrorBoundary>
  );
}
