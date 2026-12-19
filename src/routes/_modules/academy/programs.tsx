import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyProgramsView } from "@modules/academy/programs/src/presentation/views/AcademyProgramsView";

export const Route = createFileRoute("/_modules/academy/programs")({
  component: ProgramsPage,
  head: () =>
    routeHead({
      title: "Academy Programs",
      description: "Configure multi-sport curriculum and developmental programs.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ProgramsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.programs">
      <AcademyProgramsView />
    </ModuleErrorBoundary>
  );
}
