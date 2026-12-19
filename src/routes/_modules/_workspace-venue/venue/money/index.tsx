import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MoneyLandingView } from "@modules/venue/money/src/presentation/views/MoneyLandingView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/money/")({
  component: MoneyPage,
  head: () =>
    routeHead({
      title: "Money | SCRIPE Venue",
      description: "Authoritative financial receivables and manual payment tracking.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MoneyPage() {
  return (
    <ModuleErrorBoundary moduleName="money.landing.title">
      <MoneyLandingView />
    </ModuleErrorBoundary>
  );
}
