import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/app/(modules)/(workspace-venue)/venue/bookings/new/redirect";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/bookings/new")({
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
