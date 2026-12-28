import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ProgramOfferingsView } from "@modules/academy/offerings/src/presentation/views/ProgramOfferingsView";

export const Route = createFileRoute("/_modules/(academy)/academy/offerings")({
  component: OfferingsPage,
  head: () =>
    routeHead({
      title: "Academy Program Offerings",
      description: "Schedule seasonal program delivery across operational branches.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OfferingsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.offerings">
      <ProgramOfferingsView />
    </ModuleErrorBoundary>
  );
}
