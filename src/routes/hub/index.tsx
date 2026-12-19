import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(hub)/loading";
import PageError from "@/app/(hub)/error";
import { HubSwitchHost } from "@modules/home";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Standalone `/hub` Launchpad route inside `(hub)` without NexusLayout rails.
 * Renders the runtime `HubSwitchHost` (defaulting to the V05.1 Adaptive Hub with instant
 * fallback to the protected pre-V05.1 Legacy Hub backup).
 */

export const Route = createFileRoute("/hub/")({
  component: HubPage,
  head: () =>
    routeHead({
      title: "Workspace Hub",
      description: "Select your workspace to continue",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function HubPage() {
  return (
    <ModuleErrorBoundary moduleName="workspaceHub.hubTitle">
      <HubSwitchHost />
    </ModuleErrorBoundary>
  );
}
