import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const OnboardingQuestionsView = dynamic(() =>
  import("@modules/entitlements/onboarding-questions").then((m) => ({
    default: m.OnboardingQuestionsView,
  })),
);

export const metadata: Metadata = {
  title: "Onboarding Questions",
  description: "Manage the signup intelligence engine questions and answer options",
};

export default function OnboardingQuestionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.onboarding.questions.title">
      <OnboardingQuestionsView />
    </ModuleErrorBoundary>
  );
}
