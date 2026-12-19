import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(hub)/hub/legacy/loading";
import PageError from "@/app/(hub)/error";
import { LegacyWorkspaceHubView } from "@modules/home";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Standalone `/hub/legacy` route rendering the exact pre-V05.1 Launchpad backup (`80c4d2055`)
 * independently of the runtime `scr_hub_mode` preference.
 */

export const Route = createFileRoute("/hub/legacy")({
  component: LegacyHubPage,
  head: () =>
    routeHead({
      title: "Workspace Hub (Legacy)",
      description: "Protected pre-V05.1 legacy workspace hub fallback",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function LegacyHubPage() {
  return (
    <ModuleErrorBoundary moduleName="workspaceHub.hubTitle">
      <LegacyWorkspaceHubView />
    </ModuleErrorBoundary>
  );
}
