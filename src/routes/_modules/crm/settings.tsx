import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/settings/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CrmSettingsView } from "@modules/crm/settings";

/**
 * TanStack Router entry point for CRM Tenant Governance & Currency Settings.
 */

export const Route = createFileRoute("/_modules/crm/settings")({
  component: CrmSettingsPage,
  head: () =>
    routeHead({
      title: "CRM Settings & Governance | SCRIPE",
      description:
        "Server-persisted tenant CRM governance, multi-currency FX rules, custom fields studio, and pipeline roles.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmSettingsPage() {
  return (
    <ModuleErrorBoundary moduleName="crm.settings.title">
      <CrmSettingsView />
    </ModuleErrorBoundary>
  );
}
