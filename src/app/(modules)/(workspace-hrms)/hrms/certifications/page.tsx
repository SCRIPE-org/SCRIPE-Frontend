/**
 * Certification Page
 *
 * Server component that imports and renders the Certification list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CertificationListView } from "@modules/hrms/certification/src/presentation/views/CertificationListView";

export const metadata: Metadata = {
  title: "Certifications",
  description: "Manage Certifications",
};

export default function CertificationsPage() {
  return (
    <ModuleErrorBoundary moduleName="certification.title">
      <CertificationListView />
    </ModuleErrorBoundary>
  );
}
