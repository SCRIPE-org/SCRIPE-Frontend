import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Custom Fields Security & Key Management Page
 *
 * Route component that renders the Cryptographic Key Management & Migration portal.
 * Gated by custom-fields.manage-keys permission.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { KeyManagementTab } from "@/modules/custom-fields/custom-fields/key-management";

export const Route = createFileRoute("/_modules/(administration)/custom-fields/security")({
  component: CustomFieldsSecurityPage,
  head: () =>
    routeHead({
      title: "Encryption & Key Management | Custom Fields",
      description:
        "Manage tenant encryption keys, multi-version keyring, and field rewrap migrations",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CustomFieldsSecurityPage() {
  return (
    <ModuleErrorBoundary moduleName="customFieldsSecurity.title">
      <KeyManagementTab />
    </ModuleErrorBoundary>
  );
}
