import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import type { CrmOpportunity } from "../../domain/entities/OpportunityEntity";
import { OpportunityStagePlaybookCard } from "./OpportunityStagePlaybookCard";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

const opp = {
  id: "opp-1",
  title: "Enterprise Partnership",
  stageKey: "default.discovery",
} as CrmOpportunity;

describe("OpportunityStagePlaybookCard", () => {
  it("keeps Stage Playbook interactive while hiding SportsCore Venue/Academy buttons when isSportsCoreAvailable is false", () => {
    render(
      <OpportunityStagePlaybookCard
        opp={opp}
        isRtl={false}
        isSportsCoreAvailable={false}
        venueHoldStatus="idle"
        academyCohortStatus="idle"
        onVenueHold={vi.fn()}
        onAcademyCohort={vi.fn()}
      />,
    );

    expect(
      screen.getByText("crmOpportunities.commercialSuite.stagePlaybookTitle"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("deal-sports-os-handoff-card")).not.toBeInTheDocument();
    expect(screen.queryByTestId("venue-block-booking-hold-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("academy-b2b-sponsorship-btn")).not.toBeInTheDocument();
  });

  it("renders SportsCore Venue/Academy handoffs when isSportsCoreAvailable is true", () => {
    render(
      <OpportunityStagePlaybookCard
        opp={opp}
        isRtl={false}
        isSportsCoreAvailable={true}
        venueHoldStatus="idle"
        academyCohortStatus="idle"
        onVenueHold={vi.fn()}
        onAcademyCohort={vi.fn()}
      />,
    );

    expect(screen.getByTestId("deal-sports-os-handoff-card")).toBeInTheDocument();
    expect(screen.getByTestId("venue-block-booking-hold-btn")).toBeInTheDocument();
    expect(screen.getByTestId("academy-b2b-sponsorship-btn")).toBeInTheDocument();
  });
});
