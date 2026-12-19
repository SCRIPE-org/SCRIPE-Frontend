import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LegacyHubLaunchpadFallback } from "@modules/home";

const LegacyWorkspaceHubView = dynamic(
  () => import("@modules/home").then((m) => ({ default: m.LegacyWorkspaceHubView })),
  {
    loading: () => <LegacyHubLaunchpadFallback />,
  },
);

export const metadata: Metadata = {
  title: "Workspace Hub (Legacy)",
  description: "Protected pre-V05.1 legacy workspace hub fallback",
};

/**
 * Standalone `/hub/legacy` route rendering the exact pre-V05.1 Launchpad backup (`80c4d2055`)
 * independently of the runtime `scr_hub_mode` preference.
 */
export default function LegacyHubPage() {
  return (
    <ModuleErrorBoundary moduleName="workspaceHub.hubTitle">
      <LegacyWorkspaceHubView />
    </ModuleErrorBoundary>
  );
}
