import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Tenant Domains Workspace Page
 *
 * Dedicated route (`/domains`) for tenant and workspace administrators to manage
 * vanity custom domains, DNS verification challenges, routing targets, and SSL/TLS status.
 *
 * Protected under the `tenants.view` system permission mapping.
 *
 * @module app/(workspace-admin)/domains
 */

import { TenantDomainsView } from "@modules/identity/tenants";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Server component page entry point rendering the TenantDomainsView within an error boundary.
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
