import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Tenant Domains Workspace Page
 *
 * Dedicated route (`/domains`) for tenant and workspace administrators to manage
 * vanity custom domains, DNS verification challenges, routing targets, and SSL/TLS status.
 *
 * Protected under the `tenants.view` system permission mapping.
 *
 * @module routes/_modules/domains
 */

import { TenantDomainsView } from "@modules/identity/tenants";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * TanStack route page entry point rendering the TenantDomainsView within an error boundary.
 */

export const Route = createFileRoute("/_modules/domains")({
  component: DomainsPage,
  head: () =>
    routeHead({
      title: "Custom Domains",
      description: "Configure custom domains, DNS records, and SSL certificates for your workspace",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DomainsPage() {
  return (
    <ModuleErrorBoundary moduleName="tenant.domainsTitle">
      <TenantDomainsView />
    </ModuleErrorBoundary>
  );
}
