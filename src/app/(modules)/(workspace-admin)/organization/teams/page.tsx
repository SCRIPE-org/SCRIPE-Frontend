import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { TeamsView } from "@modules/organization-core/teams";

export const metadata: Metadata = {
  title: "Teams | Organization",
  description: "Manage organizational teams, team leads, and member assignments",
};

export default function TeamsPage() {
  return (
    <ModuleErrorBoundary moduleName="teams.title">
      <TeamsView />
    </ModuleErrorBoundary>
  );
}
