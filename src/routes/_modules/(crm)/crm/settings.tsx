import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CrmSettingsView } from "@modules/crm/settings";

/**
 * TanStack Router entry point for CRM Tenant Governance & Currency Settings.
 */

export const Route = createFileRoute("/_modules/(crm)/crm/settings")({
  component: CrmSettingsPage,
  head: () =>
    routeHead({
      title: "CRM Settings & Governance | SCRIPE",
      description:
        "Server-persisted tenant CRM governance, multi-currency FX rules, custom fields studio, and pipeline roles.",
    }),
  pendingComponent: SettingsPending,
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
