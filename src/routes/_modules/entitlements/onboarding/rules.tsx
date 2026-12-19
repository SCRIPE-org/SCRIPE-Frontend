import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { RecommendationRulesView } from "@modules/entitlements/recommendation-rules";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/onboarding/rules")({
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
