/**
 * StaffAvailability Page
 *
 * Server component that imports and renders the StaffAvailability list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffAvailabilityListView } from "@modules/hrms/staff-availability/src/presentation/views/StaffAvailabilityListView";

export const metadata: Metadata = {
  title: "Staff Availabilities",
  description: "Manage Staff Availabilities",
};

export default function StaffAvailabilitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="staffAvailability.title">
      <StaffAvailabilityListView />
    </ModuleErrorBoundary>
  );
}
