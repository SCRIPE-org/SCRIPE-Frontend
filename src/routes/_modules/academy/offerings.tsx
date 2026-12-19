import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ProgramOfferingsView } from "@modules/academy/offerings/src/presentation/views/ProgramOfferingsView";

export const Route = createFileRoute("/_modules/academy/offerings")({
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
