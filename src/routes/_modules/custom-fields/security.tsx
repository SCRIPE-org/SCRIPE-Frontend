import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-custom-fields)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Custom Fields Security & Key Management Page
 *
 * Route component that renders the Cryptographic Key Management & Migration portal.
 * Gated by custom-fields.manage-keys permission.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { KeyManagementTab } from "@/modules/custom-fields/custom-fields/key-management";

export const Route = createFileRoute("/_modules/custom-fields/security")({
  component: CustomFieldsSecurityPage,
  head: () =>
    routeHead({
      title: "Encryption & Key Management | Custom Fields",
      description:
        "Manage tenant encryption keys, multi-version keyring, and field rewrap migrations",
    }),
  pendingComponent: Loading,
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
