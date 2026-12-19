import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OperationsCalendarView } from "@modules/venue/operations-calendar/src/presentation/views/OperationsCalendarView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/calendar")({
  component: OperationsCalendarPage,
  head: () =>
    routeHead({
      title: "Venue Operations Calendar",
      description: "Review resource occupancy and booking state across a venue day.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OperationsCalendarPage() {
  return (
    <ModuleErrorBoundary moduleName="operationsCalendar.title">
      <OperationsCalendarView />
    </ModuleErrorBoundary>
  );
}
