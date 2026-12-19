import type { Metadata } from "next";
import { cookies } from "next/headers";
import dynamic from "next/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import {
  HUB_MODE_COOKIE_NAME,
  isHubKillSwitchEnvEnabled,
  parseHubKind,
} from "@core/ui/layout/shared/hub-switch-config";

const HubSwitchHost = dynamic(() =>
  import("@modules/home").then((m) => ({ default: m.HubSwitchHost })),
);

export const metadata: Metadata = {
  title: "Workspace Hub",
  description: "Select your workspace to continue",
};

/**
 * Standalone `/hub` Launchpad route inside `(hub)` without NexusLayout rails.
 * Reads runtime kill-switch env and `scr_hub_mode` cookie on the server so SSR and
 * initial hydration match directly without flashing the Adaptive Hub when Legacy is active.
 */
export default async function HubPage() {
  const cookieStore = await cookies();
  const initialKillSwitchActive = isHubKillSwitchEnvEnabled(process.env.SCRIPE_HUB_KILL_SWITCH);
  const initialPreference = parseHubKind(cookieStore.get(HUB_MODE_COOKIE_NAME)?.value);

  return (
    <ModuleErrorBoundary moduleName="workspaceHub.hubTitle">
      <HubSwitchHost
        initialKillSwitchActive={initialKillSwitchActive}
        initialPreference={initialPreference}
      />
    </ModuleErrorBoundary>
  );
}
