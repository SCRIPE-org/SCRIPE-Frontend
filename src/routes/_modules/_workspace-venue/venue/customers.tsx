import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueCustomersView } from "@modules/venue/customers/src/presentation/views/VenueCustomersView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/customers")({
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
