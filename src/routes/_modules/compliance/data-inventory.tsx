import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { InventoryView } from "@modules/compliance/inventory";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/data-inventory")({
  component: ComplianceInventoryPage,
  head: () =>
    routeHead({
      title: "Data Inventory",
      description:
        "View data inventory — browse all tracked personal data fields, legal bases, and export/anonymization configurations",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceInventoryPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.dataInventory">
      <InventoryView />
    </ModuleErrorBoundary>
  );
}
