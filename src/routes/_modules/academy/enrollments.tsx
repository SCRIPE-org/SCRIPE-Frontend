import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyEnrollmentsView } from "@modules/academy/enrollments/src/presentation/views/AcademyEnrollmentsView";

export const Route = createFileRoute("/_modules/academy/enrollments")({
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
