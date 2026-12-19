import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExternalLocationsView } from "@modules/academy/locations/src/presentation/views/ExternalLocationsView";

export const metadata: Metadata = {
  title: "External Locations",
  description: "Manage unmanaged external facilities and venues for training delivery.",
};

export default function LocationsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.locations">
      <ExternalLocationsView />
    </ModuleErrorBoundary>
  );
}
