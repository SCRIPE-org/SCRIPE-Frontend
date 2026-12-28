import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyEnrollmentsView } from "@modules/academy/enrollments/src/presentation/views/AcademyEnrollmentsView";

export const Route = createFileRoute("/_modules/(academy)/academy/enrollments")({
  component: EnrollmentsPage,
  head: () =>
    routeHead({
      title: "Academy Governed Enrollments",
      description: "Manage athlete enrollments, atomic capacity reservation, and finance handoff.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EnrollmentsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.enrollments">
      <AcademyEnrollmentsView />
    </ModuleErrorBoundary>
  );
}
