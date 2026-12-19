import type { HomeDashboard } from "@modules/monitoring/home-dashboard";

/** Resolve on demand inside enabled queries. Never retain a tenant's repository. */
export async function resolveHomeDashboard(): Promise<HomeDashboard> {
  const { getHomeDashboard } = await import("@modules/monitoring/home-dashboard");
  return getHomeDashboard();
}
