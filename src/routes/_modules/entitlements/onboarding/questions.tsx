import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { OnboardingQuestionsView } from "@modules/entitlements/onboarding-questions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/onboarding/questions")({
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
