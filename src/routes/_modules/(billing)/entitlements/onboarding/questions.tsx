import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { OnboardingQuestionsView } from "@modules/entitlements/onboarding-questions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/onboarding/questions")({
  component: OnboardingQuestionsPage,
  head: () =>
    routeHead({
      title: "Onboarding Questions",
      description: "Manage the signup intelligence engine questions and answer options",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OnboardingQuestionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.onboarding.questions.title">
      <OnboardingQuestionsView />
    </ModuleErrorBoundary>
  );
}
