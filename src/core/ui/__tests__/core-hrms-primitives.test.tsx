import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { StatusBadge } from "../status-badge";
import { LifecycleTimeline } from "../lifecycle-timeline";
import { WeeklySchedulePreview } from "../weekly-schedule-preview";

describe("Core promoted HRMS primitives", () => {
  it("renders StatusBadge using configured tone map", () => {
    render(<StatusBadge status="Approved" label="Approved" toneMap={{ Approved: "success" }} />);
    const badge = screen.getByText("Approved");
    expect(badge.className).toContain("text-success");
  });

  it("renders LifecycleTimeline entries with RTL logical border and previous/new boxes", () => {
    const { container } = render(
      <LifecycleTimeline
        emptyMessage="No history"
        effectivePrefix="Effective"
        recordedPrefix="Recorded"
        previousLabel="Previous"
        newLabel="Updated To"
        items={[
          {
            id: "1",
            badgeLabel: "Hire",
            badgeTone: "success",
            effectiveDateLabel: "2026-12-01",
            reason: "Initial onboarding",
            previousSummary: "Candidate",
            newSummary: "EMP-000001",
          },
        ]}
      />,
    );

    expect(container.firstElementChild?.className).toContain("border-s-2");
    expect(screen.getByText("Hire")).toBeInTheDocument();
    expect(screen.getByText("Initial onboarding")).toBeInTheDocument();
    expect(screen.getByText("EMP-000001")).toBeInTheDocument();
  });

  it("renders 7-day WeeklySchedulePreview strip", () => {
    render(
      <WeeklySchedulePreview
        getDayLabel={(idx) => `D${idx}`}
        toLabel="to"
        offLabel="Off"
        days={[
          {
            dayOfWeek: 0,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            expectedHours: 8,
          },
          { dayOfWeek: 5, isWorkingDay: false, expectedHours: 0 },
        ]}
      />,
    );

    expect(screen.getByText("D0")).toBeInTheDocument();
    expect(screen.getByText("09:00")).toBeInTheDocument();
    expect(screen.getByText("8.0h")).toBeInTheDocument();
    expect(screen.getAllByText("Off").length).toBeGreaterThanOrEqual(1);
  });
});
