import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PresetsView } from "@modules/data-transfer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route handler for /data-exchange/presets rendering the Presets View.
 */

export const Route = createFileRoute("/_modules/data-exchange/presets")({
  component: DataExchangePresetsPage,
  head: () =>
    routeHead({
      title: "SCRIPE Saved Mapping Presets",
      description: "Persisted column mapping templates for repeatable automated data intake",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DataExchangePresetsPage() {
  return (
    <ModuleErrorBoundary moduleName="adminDataTransferPresets.title">
      <PresetsView />
    </ModuleErrorBoundary>
  );
}
