import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionComparisonView } from "@modules/entitlements/editions/src/presentation/views/EditionComparisonView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/compare")({
  component: EditionComparisonPage,
  head: () =>
    routeHead({
      title: "Compare Editions",
      description: "Side-by-side comparison of platform editions and their feature allocations",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditionComparisonPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.comparison.heroTitle">
      <EditionComparisonView />
    </ModuleErrorBoundary>
  );
}
