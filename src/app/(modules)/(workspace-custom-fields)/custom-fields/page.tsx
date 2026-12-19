/**
 * CustomFields Page
 *
 * Server component that imports and renders the CustomField list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CustomFieldListView } from "@modules/custom-fields/custom-field";

export const metadata: Metadata = {
  title: "Custom Fields",
  description: "Manage custom field definitions",
};

export default function CustomFieldsPage() {
  return (
    <ModuleErrorBoundary moduleName="customField.title">
      <CustomFieldListView />
    </ModuleErrorBoundary>
  );
}
