import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ProgramOfferingsView } from "@modules/academy/offerings/src/presentation/views/ProgramOfferingsView";

export const metadata: Metadata = {
  title: "Academy Program Offerings",
  description: "Schedule seasonal program delivery across operational branches.",
};

export default function OfferingsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.offerings">
      <ProgramOfferingsView />
    </ModuleErrorBoundary>
  );
}
