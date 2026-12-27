"use client";

import { useState } from "react";
import { Card } from "@core/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { ActivityTimeline } from "@modules/crm/types";
import type { CrmWorkflowDefinition } from "@modules/crm/types";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";
import type {
  CrmOpportunity,
  CrmOpportunityApprovalDecision,
  CrmOpportunityStageHistory,
  DealContactRole,
  RecordOpportunityApprovalInput,
} from "../../domain/entities/OpportunityEntity";
import { OpportunityApprovalsCard } from "./OpportunityApprovalsCard";
import { OpportunityAuditTimeline } from "./OpportunityAuditTimeline";
import { OpportunityCommercialAndCommitteeSection } from "./OpportunityCommercialAndCommitteeSection";
import { OpportunityCommercialQuoteAndPlaybookSection } from "./OpportunityCommercialQuoteAndPlaybookSection";
import { OpportunityHqFulfillmentHandoffCard } from "./OpportunityHqFulfillmentHandoffCard";

/** Props for `OpportunityDetailTabsSection`. */
export interface OpportunityDetailTabsSectionProps {
  readonly t: (key: string, params?: Record<string, string | number>) => string;
  readonly isRtl: boolean;
  readonly opp: CrmOpportunity;
  readonly stageHistory: CrmOpportunityStageHistory[];
  readonly contactRoles: DealContactRole[];
  readonly activeDealWorkflow?: CrmWorkflowDefinition | null;
  readonly crmRoles?: readonly CrmScopedRoleDefinition[];
  readonly approvals?: readonly CrmOpportunityApprovalDecision[];
  readonly isRecordingApproval?: boolean;
  readonly onRecordApproval?: (input: RecordOpportunityApprovalInput) => Promise<boolean>;
  readonly fulfillmentRequested: boolean;
  readonly isRequestingFulfillment: boolean;
  readonly submitError: string | null;
  readonly onRequestFulfillmentHandoff: () => void;
  readonly onAddContactRole: (input: {
    canonicalContactId: string;
    contactName: string;
    stakeholderRole: DealContactRole["stakeholderRole"];
    isPrimary: boolean;
    influenceNotes?: string;
  }) => Promise<void>;
  readonly onRemoveContactRole: (roleId: string) => Promise<void>;
}

type OpportunityDetailTab = "overview" | "commercial" | "activity";

/** Tabbed workspace inside Deal 360 uniting Playbook, Commercial Quote & Committee, and Activity Audit. */
export function OpportunityDetailTabsSection({
  t,
  isRtl,
  opp,
  stageHistory,
  contactRoles,
  activeDealWorkflow,
  crmRoles = [],
  approvals = [],
  isRecordingApproval = false,
  onRecordApproval,
  fulfillmentRequested,
  isRequestingFulfillment,
  submitError,
  onRequestFulfillmentHandoff,
  onAddContactRole,
  onRemoveContactRole,
}: OpportunityDetailTabsSectionProps) {
  const [trackedOppId, setTrackedOppId] = useState(opp.id);
  const [activeTab, setActiveTab] = useState<OpportunityDetailTab>("overview");
  const [visitedTabs, setVisitedTabs] = useState<Set<OpportunityDetailTab>>(
    () => new Set<OpportunityDetailTab>(["overview"]),
  );

  if (opp.id !== trackedOppId) {
    setTrackedOppId(opp.id);
    setActiveTab("overview");
    setVisitedTabs(new Set<OpportunityDetailTab>(["overview"]));
  }

  const handleTabChange = (nextTab: string) => {
    const resolved: OpportunityDetailTab =
      nextTab === "commercial" || nextTab === "activity" ? nextTab : "overview";
    setActiveTab(resolved);
    setVisitedTabs((prev) => {
      if (prev.has(resolved)) return prev;
      const next = new Set(prev);
      next.add(resolved);
      return next;
    });
  };

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
      <TabsList className="bg-nx-surface border border-nx-line p-1">
        <TabsTrigger
          value="overview"
          className="text-xs data-[state=active]:bg-nx-accent-wash data-[state=active]:text-nx-accent font-semibold"
        >
          {t("crmOpportunities.tabs.overview")}
        </TabsTrigger>
        <TabsTrigger
          value="commercial"
          className="text-xs data-[state=active]:bg-nx-accent-wash data-[state=active]:text-nx-accent font-semibold"
        >
          {t("crmOpportunities.tabs.commercial")}
        </TabsTrigger>
        <TabsTrigger
          value="activity"
          className="text-xs data-[state=active]:bg-nx-accent-wash data-[state=active]:text-nx-accent font-semibold"
        >
          {t("crmOpportunities.tabs.activity")}
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value="overview"
        forceMount={visitedTabs.has("overview") ? true : undefined}
        className="space-y-4 data-[state=inactive]:hidden"
      >
        <OpportunityCommercialQuoteAndPlaybookSection opp={opp} isRtl={isRtl} mode="playbook" />
        <OpportunityApprovalsCard
          t={t}
          isRtl={isRtl}
          opp={opp}
          activeDealWorkflow={activeDealWorkflow}
          crmRoles={crmRoles}
          approvals={approvals}
          isRecordingApproval={isRecordingApproval}
          onRecordApproval={onRecordApproval}
        />
        <OpportunityHqFulfillmentHandoffCard
          t={t}
          opp={opp}
          fulfillmentRequested={fulfillmentRequested}
          isRequestingFulfillment={isRequestingFulfillment}
          onRequestFulfillmentHandoff={onRequestFulfillmentHandoff}
        />
      </TabsContent>

      <TabsContent
        value="commercial"
        forceMount={visitedTabs.has("commercial") ? true : undefined}
        className="space-y-4 data-[state=inactive]:hidden"
      >
        <OpportunityCommercialAndCommitteeSection
          opp={opp}
          isRtl={isRtl}
          stageHistory={stageHistory}
          contactRoles={contactRoles}
          onAddContactRole={onAddContactRole}
          onRemoveContactRole={onRemoveContactRole}
          submitError={submitError}
        />
      </TabsContent>

      <TabsContent
        value="activity"
        forceMount={visitedTabs.has("activity") ? true : undefined}
        className="space-y-4 data-[state=inactive]:hidden"
      >
        <Card className="p-5 border-nx-line bg-nx-surface">
          <ActivityTimeline
            key={`${opp.id}-${opp.rowVersion || ""}`}
            opportunityId={opp.id}
            targetLabel={opp.title}
          />
        </Card>
        <OpportunityAuditTimeline stageHistory={stageHistory} isRtl={isRtl} />
      </TabsContent>
    </Tabs>
  );
}
