import { redirect } from "@tanstack/react-router";

/**
 * Route Compatibility Redirect
 *
 * In SCRIPE Platform Administration IA, the legacy /dashboard route is retired
 * and replaced by the unified /overview route (Platform Command Center / Tenant Organization Control Center).
 * Any direct navigation to /dashboard is permanently redirected to /overview.
 */
export function redirectPage() {
  throw redirect({ to: "/overview", replace: true });
}
