import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const EditionComparisonView = dynamic(() =>
  import("@modules/entitlements/editions/src/presentation/views/EditionComparisonView").then(
    (m) => ({
      default: m.EditionComparisonView,
    }),
  ),
);

export const metadata: Metadata = {
  title: "Compare Editions",
  description: "Side-by-side comparison of platform editions and their feature allocations",
};

export default function EditionComparisonPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.comparison.heroTitle">
      <EditionComparisonView />
    </ModuleErrorBoundary>
  );
}
