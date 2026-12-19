import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueSettingsView } from "@modules/venue/settings/src/presentation/views/VenueSettingsView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/settings")({
  component: VenueSettingsPage,
  head: () =>
    routeHead({
      title: "Settings | Venue",
      description:
        "Configure branch details, booking preferences, team collaboration, and advanced options.",
    }),
  pendingComponent: Loading,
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
