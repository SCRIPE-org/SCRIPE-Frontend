import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { RecommendationRulesView } from "@modules/entitlements/recommendation-rules";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/onboarding/rules")({
  component: RecommendationRulesPage,
  head: () =>
    routeHead({
      title: "Recommendation Rules",
      description: "Configure the scoring rules that drive plan recommendations during signup",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RecommendationRulesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.onboarding.rules.title">
      <RecommendationRulesView />
    </ModuleErrorBoundary>
  );
}
