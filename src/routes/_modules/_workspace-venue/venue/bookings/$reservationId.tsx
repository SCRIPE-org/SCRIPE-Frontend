import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { Booking360View } from "@modules/venue/booking-360/src/presentation/views/Booking360View";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/bookings/$reservationId")({
  component: BookingDetailPage,
  head: () =>
    routeHead({
      title: "Venue Booking",
      description: "Operational reservation detail.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function BookingDetailPage() {
  const params = Route.useParams();
  const { reservationId } = params;
  return (
    <ModuleErrorBoundary moduleName="booking360.eyebrow">
      <Booking360View reservationId={reservationId} />
    </ModuleErrorBoundary>
  );
}
