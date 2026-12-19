import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademySeasonsView } from "@modules/academy/seasons/src/presentation/views/AcademySeasonsView";

export const metadata: Metadata = {
  title: "Academy Seasons",
  description: "Manage academy terms and delivery seasons.",
};

export default function SeasonsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.seasons">
      <AcademySeasonsView />
    </ModuleErrorBoundary>
  );
}
