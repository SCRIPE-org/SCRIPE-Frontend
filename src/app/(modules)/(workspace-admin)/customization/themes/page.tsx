import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const ThemeManagementView = dynamic(() =>
  import("@modules/customization/branding").then((m) => ({
    default: m.ThemeManagementView,
  })),
);

export const metadata: Metadata = {
  title: "Theme Management",
  description: "Manage, create, and organize login page themes for the marketplace",
};

export default function ThemeManagementPage() {
  return (
    <ModuleErrorBoundary moduleName="studio.themeManagement.title">
      <ThemeManagementView />
    </ModuleErrorBoundary>
  );
}
