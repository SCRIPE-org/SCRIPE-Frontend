import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/shell/modules/workspace-venue/venue/bookings/new/redirect";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/bookings/new")({
  beforeLoad: redirectPage,
  head: () =>
    routeHead({
      title: "New Venue Booking",
      description: "Create, hold, and confirm an operator-assisted venue booking.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
