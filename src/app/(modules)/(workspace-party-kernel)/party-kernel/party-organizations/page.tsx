/**
 * PartyOrganization Page
 *
 * Server component that imports and renders the PartyOrganization list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyOrganizationListView } from "@modules/party-kernel/party-organization/src/presentation/views/PartyOrganizationListView";

export const metadata: Metadata = {
  title: "Party Organizations",
  description: "Manage Party Organizations",
};

export default function PartyOrganizationsPage() {
  return (
    <ModuleErrorBoundary moduleName="partyOrganization.title">
      <PartyOrganizationListView />
    </ModuleErrorBoundary>
  );
}
