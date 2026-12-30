import { monitoringContainer } from "../di";
import type { IDashboardRepository } from "../dashboard/src/domain/interfaces/IDashboardRepository";

/** Read-only dashboard operations available outside Monitoring. */
export type HomeDashboard = Pick<
  IDashboardRepository,
  "getSummary" | "getRecentChanges" | "getLoginActivity"
>;

export function getHomeDashboard(): HomeDashboard {
  return monitoringContainer.dashboardRepository;
}
