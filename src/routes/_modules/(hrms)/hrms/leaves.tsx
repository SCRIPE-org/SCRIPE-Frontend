import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeaveManagementView } from "@modules/hrms/leaves";

export const Route = createFileRoute("/_modules/(hrms)/hrms/leaves")({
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
