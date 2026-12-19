/**
 * EmploymentRecord Page
 *
 * Server component that imports and renders the EmploymentRecord list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmploymentRecordListView } from "@modules/hrms/employment-record/src/presentation/views/EmploymentRecordListView";

export const metadata: Metadata = {
  title: "Employment Records",
  description: "Manage Employment Records",
};

export default function EmploymentRecordsPage() {
  return (
    <ModuleErrorBoundary moduleName="employmentRecord.title">
      <EmploymentRecordListView />
    </ModuleErrorBoundary>
  );
}
