import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionComparisonView } from "@modules/entitlements/editions/src/presentation/views/EditionComparisonView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/editions/compare")({
  component: EditionComparisonPage,
  head: () =>
    routeHead({
      title: "Compare Editions",
      description: "Side-by-side comparison of platform editions and their feature allocations",
    }),
  pendingComponent: DetailRecordPending,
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
