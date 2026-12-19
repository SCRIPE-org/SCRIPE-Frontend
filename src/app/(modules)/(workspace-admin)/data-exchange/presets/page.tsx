import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const PresetsView = dynamic(() =>
  import("@modules/data-transfer").then((m) => ({ default: m.PresetsView })),
);

export const metadata: Metadata = {
  title: "SCRIPE Saved Mapping Presets",
  description: "Persisted column mapping templates for repeatable automated data intake",
};

/**
 * Route handler for /data-exchange/presets rendering the Presets View.
 */
export default function DataExchangePresetsPage() {
  return (
    <ModuleErrorBoundary moduleName="adminDataTransferPresets.title">
      <PresetsView />
    </ModuleErrorBoundary>
  );
}
