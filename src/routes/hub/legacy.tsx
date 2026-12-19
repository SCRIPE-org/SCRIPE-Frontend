import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/hub/hub/legacy/Loading";
import PageError from "@/shell/hub/Error";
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
