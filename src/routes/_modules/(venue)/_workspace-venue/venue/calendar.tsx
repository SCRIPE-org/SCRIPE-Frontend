import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OperationsCalendarView } from "@modules/venue/operations-calendar/src/presentation/views/OperationsCalendarView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/calendar")({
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
