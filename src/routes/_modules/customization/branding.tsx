import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantSettingsView } from "@modules/customization/tenant-settings";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/branding")({
  component: BrandingPage,
  head: () =>
    routeHead({
      title: "Branding Settings",
      description: "Configure tenant branding, logos, colors, and display settings",
    }),
  pendingComponent: Loading,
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
