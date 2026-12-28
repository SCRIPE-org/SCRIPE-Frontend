import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyProgramsView } from "@modules/academy/programs/src/presentation/views/AcademyProgramsView";

export const Route = createFileRoute("/_modules/(academy)/academy/programs")({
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
