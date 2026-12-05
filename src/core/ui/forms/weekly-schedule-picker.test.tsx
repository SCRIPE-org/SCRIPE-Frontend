import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WeeklySchedulePicker } from "./weekly-schedule-picker";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, any>) => params?.defaultValue ?? key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    cardStyle: "default",
    badgeStyle: "pill",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

describe("WeeklySchedulePicker", () => {
  it("uses caller-supplied timezone without hardcoding Asia/Riyadh and emits valid schedule", () => {
    const onChange = vi.fn();
    render(<WeeklySchedulePicker timeZoneId="Africa/Cairo" onChange={onChange} />);

    expect(screen.getByText("Africa/Cairo")).toBeInTheDocument();
    expect(screen.queryByText("Asia/Riyadh")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sunday" }));
    fireEvent.click(screen.getByRole("button", { name: "Tuesday" }));

    fireEvent.change(screen.getByLabelText("Start time"), { target: { value: "17:00" } });
    fireEvent.change(screen.getByLabelText("End time"), { target: { value: "18:30" } });

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]?.[0];
    expect(lastCall).toMatchObject({
      daysOfWeek: [0, 2],
      startTime: "17:00",
      endTime: "18:30",
      timeZoneId: "Africa/Cairo",
      isValid: true,
    });
    expect(lastCall.descriptionEn).toContain("Sunday, Tuesday 17:00 - 18:30 (Africa/Cairo)");
    expect(lastCall.descriptionAr).toContain("الأحد، الثلاثاء 17:00 - 18:30 (Africa/Cairo)");
  });

  it("shows validation alerts when end time precedes start time or timezone is invalid", () => {
    const onChange = vi.fn();
    render(
      <WeeklySchedulePicker
        initialDaysOfWeek={[1]}
        initialStartTime="18:00"
        initialEndTime="17:00"
        initialTimeZoneId="Invalid/Zone"
        onChange={onChange}
      />,
    );

    const alerts = screen.getAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Invalid IANA time zone.")).toBeInTheDocument();
    expect(screen.getByText("End time must be after start time.")).toBeInTheDocument();

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]?.[0];
    expect(lastCall.isValid).toBe(false);
  });
});
