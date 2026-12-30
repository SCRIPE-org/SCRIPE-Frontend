import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { Booking360View } from "@modules/venue/booking-360/src/presentation/views/Booking360View";

export const Route = createFileRoute(
  "/_modules/(venue)/_workspace-venue/venue/bookings/$reservationId",
)({
  component: BookingDetailPage,
  head: () =>
    routeHead({
      title: "Venue Booking",
      description: "Operational reservation detail.",
    }),
  pendingComponent: DetailRecordPending,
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
