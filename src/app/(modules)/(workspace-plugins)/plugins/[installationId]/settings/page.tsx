import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const PluginSettingsView = dynamic(() =>
  import("@modules/plugins").then((m) => ({ default: m.PluginSettingsView })),
);

export const metadata: Metadata = {
  title: "Plugin Settings",
  description: "Configure settings for an installed plugin",
};

interface PluginSettingsPageProps {
  params: { installationId: string };
}

export default function PluginSettingsPage({ params }: PluginSettingsPageProps) {
  const { installationId } = params;
  return (
    <ModuleErrorBoundary moduleName="plugins.settings">
      <PluginSettingsView installationId={installationId} />
    </ModuleErrorBoundary>
  );
}
