import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const HubSwitchHost = dynamic(() =>
  import("@modules/home").then((m) => ({ default: m.HubSwitchHost })),
);

export const metadata: Metadata = {
  title: "Workspace Hub",
  description: "Select your workspace to continue",
};

/**
 * Standalone `/hub` Launchpad route inside `(hub)` without NexusLayout rails.
 * Renders the runtime `HubSwitchHost` (defaulting to the V05.1 Adaptive Hub with instant
 * fallback to the protected pre-V05.1 Legacy Hub backup).
 */
export default function HubPage() {
  return (
    <ModuleErrorBoundary moduleName="workspaceHub.hubTitle">
      <HubSwitchHost />
    </ModuleErrorBoundary>
  );
}
