import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueSettingsView } from "@modules/venue/settings/src/presentation/views/VenueSettingsView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/settings")({
  component: VenueSettingsPage,
  head: () =>
    routeHead({
      title: "Settings | Venue",
      description:
        "Configure branch details, booking preferences, team collaboration, and advanced options.",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenueSettingsPage() {
  return (
    <ModuleErrorBoundary moduleName="venue.settings">
      <Suspense fallback={<ModulesLoadingSkeleton variant="table" />}>
        <VenueSettingsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
