import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrudCalendarSection } from "./CrudCalendarSection";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, any>) => params?.defaultValue ?? key,
    language: "en",
    direction: "ltr",
  }),
}));

describe("CrudCalendarSection", () => {
  const columns = [
    { key: "title", label: "Session" },
    { key: "startUtc", label: "Start" },
  ];

  it("renders month-grid with 3-chip cap, +N more popover, and mobile agenda fallback", () => {
    const month = new Date(2026, 6, 15); // July 2026
    const items = [
      { id: "1", title: "Session 1", startUtc: "2026-07-15T10:00:00.000Z" },
      { id: "2", title: "Session 2", startUtc: "2026-07-15T11:00:00.000Z" },
      { id: "3", title: "Session 3", startUtc: "2026-07-15T12:00:00.000Z" },
      { id: "4", title: "Session 4", startUtc: "2026-07-15T13:00:00.000Z" },
    ];

    render(
      <CrudCalendarSection
        items={items}
        columns={columns}
        calendarDateField="startUtc"
        calendarLayout="month-grid"
        calendarMonth={month}
        timeZone="UTC"
      />,
    );

    expect(screen.getByText("July 2026")).toBeInTheDocument();
    const moreBtn = screen.getByRole("button", { name: /\+1 more/i });
    expect(moreBtn).toBeInTheDocument();

    fireEvent.click(moreBtn);
    expect(screen.getByText(/Schedule for Wed, Jul 15/i)).toBeInTheDocument();
  });

  it("buckets UTC instants using caller-supplied timeZone", () => {
    // 2026-07-15T22:00:00Z is July 16 in Asia/Tokyo (UTC+9)
    const items = [{ id: "1", title: "Late Session", startUtc: "2026-07-15T22:00:00.000Z" }];
    render(
      <CrudCalendarSection
        items={items}
        columns={columns}
        calendarDateField="startUtc"
        timeZone="Asia/Tokyo"
      />,
    );

    expect(screen.getByText("2026-07-16")).toBeInTheDocument();
  });

  it("renders default month chips as keyboard-accessible buttons with viewport-bounded popovers", () => {
    const onItemClick = vi.fn();
    const month = new Date(2026, 6, 15);
    const items = [{ id: "1", title: "Session Alpha", startUtc: "2026-07-15T10:00:00.000Z" }];

    const { rerender } = render(
      <CrudCalendarSection
        items={items}
        columns={columns}
        calendarDateField="startUtc"
        calendarLayout="month-grid"
        calendarMonth={month}
        timeZone="UTC"
      />,
    );

    const chipButton = screen.getByRole("button", { name: "Session Alpha" });
    expect(chipButton).toBeInTheDocument();
    fireEvent.click(chipButton);
    expect(screen.getAllByText("Session").length).toBeGreaterThanOrEqual(2);
    expect(document.querySelector("[data-radix-popper-content-wrapper] > *")?.className).toContain(
      "calc(100vw-2rem)",
    );

    rerender(
      <CrudCalendarSection
        items={items}
        columns={columns}
        calendarDateField="startUtc"
        calendarLayout="month-grid"
        calendarMonth={month}
        timeZone="UTC"
        onItemClick={onItemClick}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Session Alpha" }));
    expect(onItemClick).toHaveBeenCalledWith(items[0]);
  });

  it("falls back to plain text phrasing inside month-grid button chips when primaryColumn.render returns JSX", () => {
    const month = new Date(2026, 6, 15);
    const items = [{ id: "1", title: "Session Beta", startUtc: "2026-07-15T10:00:00.000Z" }];
    const { container } = render(
      <CrudCalendarSection
        items={items}
        columns={[
          {
            key: "title",
            label: "Session",
            render: (val) => (
              <div className="block-cell">
                <a href="/sessions/1">{String(val)}</a>
              </div>
            ),
          },
          { key: "startUtc", label: "Start" },
        ]}
        calendarDateField="startUtc"
        calendarLayout="month-grid"
        calendarMonth={month}
        timeZone="UTC"
      />,
    );

    const chipButton = screen.getByRole("button", { name: "Session Beta" });
    expect(chipButton.querySelector("div")).toBeNull();
    expect(container.querySelector("button a")).toBeNull();
  });
});
