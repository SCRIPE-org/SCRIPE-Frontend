import { useEffect } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  OpportunityStageTransitionKind,
  type CrmOpportunity,
  type CrmOpportunityStageHistory,
} from "../../domain/entities/OpportunityEntity";
import { OpportunityDetailTabsSection } from "./OpportunityDetailTabsSection";

const activityTimelineMountSpy = vi.fn();
const activityTimelineUnmountSpy = vi.fn();
const commercialCommitteeMountSpy = vi.fn();
const commercialCommitteeUnmountSpy = vi.fn();
const playbookMountSpy = vi.fn();

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: "en", direction: "ltr" }),
}));

vi.mock("@modules/crm/types", () => ({
  ActivityTimeline: ({ opportunityId }: { opportunityId?: string }) => {
    useEffect(() => {
      activityTimelineMountSpy(opportunityId);
      return () => activityTimelineUnmountSpy(opportunityId);
    }, [opportunityId]);
    return <div data-testid="mock-activity-timeline">{opportunityId}</div>;
  },
}));

vi.mock("./OpportunityCommercialQuoteAndPlaybookSection", () => ({
  OpportunityCommercialQuoteAndPlaybookSection: () => {
    useEffect(() => {
      playbookMountSpy();
    }, []);
    return <div data-testid="mock-playbook-section" />;
  },
}));

vi.mock("./OpportunityApprovalsCard", () => ({
  OpportunityApprovalsCard: () => <div data-testid="mock-approvals-card" />,
}));

vi.mock("./OpportunityHqFulfillmentHandoffCard", () => ({
  OpportunityHqFulfillmentHandoffCard: () => <div data-testid="mock-hq-handoff-card" />,
}));

vi.mock("./OpportunityCommercialAndCommitteeSection", () => ({
  OpportunityCommercialAndCommitteeSection: () => {
    useEffect(() => {
      commercialCommitteeMountSpy();
      return () => commercialCommitteeUnmountSpy();
    }, []);
    return <div data-testid="mock-commercial-committee-section" />;
  },
}));

vi.mock("./OpportunityAuditTimeline", () => ({
  OpportunityAuditTimeline: () => <div data-testid="mock-audit-timeline" />,
}));

describe("OpportunityDetailTabsSection lazy tab mounting", () => {
  const sampleOpp = {
    id: "opp-1",
    title: "Enterprise Academy Deal",
    stageKey: "default.discovery",
    status: "Open",
    rowVersion: "v1",
  } as CrmOpportunity;

  const sampleHistory: CrmOpportunityStageHistory[] = [
    {
      id: "hist-1",
      opportunityId: "opp-1",
      pipelineId: "pipe-1",
      pipelineVersion: 1,
      fromStageKey: null,
      toStageKey: "default.discovery",
      fromStageLabelEnSnapshot: null,
      toStageLabelEnSnapshot: "Discovery",
      fromStatus: null,
      toStatus: "Open",
      transitionKind: OpportunityStageTransitionKind.Created,
      usedStageOverride: false,
      reason: "Created",
      actorUserId: "user-1",
      occurredAtUtc: "2026-10-01T12:00:00Z",
    },
  ];

  it("does not mount commercial or activity panels until their tabs are activated", () => {
    vi.clearAllMocks();

    render(
      <OpportunityDetailTabsSection
        t={(k) => k}
        isRtl={false}
        opp={sampleOpp}
        stageHistory={sampleHistory}
        contactRoles={[]}
        fulfillmentRequested={false}
        isRequestingFulfillment={false}
        submitError={null}
        onRequestFulfillmentHandoff={vi.fn()}
        onAddContactRole={vi.fn().mockResolvedValue(undefined)}
        onRemoveContactRole={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(playbookMountSpy).toHaveBeenCalledTimes(1);
    expect(commercialCommitteeMountSpy).not.toHaveBeenCalled();
    expect(activityTimelineMountSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId("mock-commercial-committee-section")).toBeNull();
    expect(screen.queryByTestId("mock-activity-timeline")).toBeNull();

    // Activating commercial mounts committee cleanly without waking activity timeline
    fireEvent.mouseDown(screen.getByRole("tab", { name: "crmOpportunities.tabs.commercial" }));
    expect(commercialCommitteeMountSpy).toHaveBeenCalledTimes(1);
    expect(activityTimelineMountSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId("mock-commercial-committee-section")).toBeDefined();
    expect(screen.queryByTestId("mock-activity-timeline")).toBeNull();

    // Activating activity lazily mounts ActivityTimeline and preserves previously visited commercial panel
    fireEvent.mouseDown(screen.getByRole("tab", { name: "crmOpportunities.tabs.activity" }));
    expect(activityTimelineMountSpy).toHaveBeenCalledTimes(1);
    expect(activityTimelineMountSpy).toHaveBeenCalledWith("opp-1");
    expect(screen.getByTestId("mock-activity-timeline")).toBeDefined();
    expect(screen.getByTestId("mock-audit-timeline")).toBeDefined();
    expect(screen.getByTestId("mock-commercial-committee-section")).toBeDefined();

    // Switching back to commercial and activity does not unmount or remount visited tabs
    fireEvent.mouseDown(screen.getByRole("tab", { name: "crmOpportunities.tabs.commercial" }));
    fireEvent.mouseDown(screen.getByRole("tab", { name: "crmOpportunities.tabs.activity" }));
    expect(commercialCommitteeMountSpy).toHaveBeenCalledTimes(1);
    expect(commercialCommitteeUnmountSpy).not.toHaveBeenCalled();
    expect(activityTimelineMountSpy).toHaveBeenCalledTimes(1);
    expect(activityTimelineUnmountSpy).not.toHaveBeenCalled();
  });
});
