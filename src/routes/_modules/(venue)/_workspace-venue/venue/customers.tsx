import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueCustomersView } from "@modules/venue/customers/src/presentation/views/VenueCustomersView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/customers")({
  component: VenueCustomersPage,
  head: () =>
    routeHead({
      title: "Customers | Venue",
      description: "View and manage venue customers, contact details, and bookings.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenueCustomersPage() {
  return (
    <ModuleErrorBoundary moduleName="venue.customers">
      <Suspense fallback={<ModulesLoadingSkeleton variant="table" />}>
        <VenueCustomersView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
