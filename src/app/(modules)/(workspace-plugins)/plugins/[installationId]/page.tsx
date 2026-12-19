import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route: /plugins/[installationId]
 *
 * Plugin detail page — loads InstalledPluginDetailView which embeds
 * the plugin's own UI via the PluginFrame (postMessage SDK bridge).
 *
 * H-07: Wires PluginFrame SDK to the installed plugin detail page.
 */
const InstalledPluginDetailView = dynamic(() =>
  import("@modules/plugins").then((m) => ({ default: m.InstalledPluginDetailView })),
);

export const metadata: Metadata = {
  title: "Plugin Detail",
  description: "View details and embedded UI for an installed plugin",
};

interface PluginDetailPageProps {
  params: { installationId: string };
}

export default function PluginDetailPage({ params }: PluginDetailPageProps) {
  const { installationId } = params;
  return (
    <ModuleErrorBoundary moduleName="plugins.pluginDetailTitle">
      <InstalledPluginDetailView installationId={installationId} />
    </ModuleErrorBoundary>
  );
}
