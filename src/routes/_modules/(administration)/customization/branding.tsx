import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantSettingsView } from "@modules/customization/tenant-settings";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/customization/branding")({
  component: BrandingPage,
  head: () =>
    routeHead({
      title: "Branding Settings",
      description: "Configure tenant branding, logos, colors, and display settings",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function BrandingPage() {
  return (
    <ModuleErrorBoundary moduleName="tenantSettings.title">
      <TenantSettingsView />
    </ModuleErrorBoundary>
  );
}
