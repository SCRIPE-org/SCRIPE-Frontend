import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OpportunityDetailView } from "@modules/crm/opportunities";

export const metadata: Metadata = {
  title: "Opportunity Details | SCRIPE CRM",
  description: "View and manage CRM Opportunity lifecycle, stage history, and commercial closure.",
};

interface CrmOpportunityDetailPageProps {
  params: { id: string };
}

export default function CrmOpportunityDetailPage({ params }: CrmOpportunityDetailPageProps) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="crmOpportunities.detail.dealDetails">
      <OpportunityDetailView opportunityId={id} />
    </ModuleErrorBoundary>
  );
}
