import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const InstalledPluginsView = dynamic(() =>
  import("@modules/plugins").then((m) => ({ default: m.InstalledPluginsView })),
);

export const metadata: Metadata = {
  title: "Installed Plugins",
  description: "Manage your installed plugins",
};

export default function InstalledPluginsPage() {
  return (
    <ModuleErrorBoundary moduleName="plugins.installed">
      <InstalledPluginsView />
    </ModuleErrorBoundary>
  );
}
