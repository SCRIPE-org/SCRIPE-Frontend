import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { TenantWidgetSettingsDialog } from "../tenant-command-center/TenantWidgetSettingsDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

describe("TenantWidgetSettingsDialog chartType persistence", () => {
  it("shows area/bar/line selector for supportsChartType widgets and persists selected chartType", () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <TenantWidgetSettingsDialog
        isOpen={true}
        onClose={onClose}
        onSave={onSave}
        widgetItem={{
          id: "widget-charts",
          widgetId: "activityCharts",
          colSpan: 8,
          visible: true,
          settings: { chartType: "area", itemLimit: 10 },
        }}
      />,
    );

    expect(
      screen.getByRole("button", { name: "tenantCommandCenter.settings.chartTypeArea" }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(
      screen.getByRole("button", { name: "tenantCommandCenter.settings.chartTypeLine" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "common.save" }));

    expect(onSave).toHaveBeenCalledWith("widget-charts", {
      customTitle: undefined,
      colSpan: 8,
      settings: { chartType: "line" },
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides chartType selector and omits settings for non-chart widgets", () => {
    const onSave = vi.fn();
    render(
      <TenantWidgetSettingsDialog
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        widgetItem={{
          id: "widget-hero",
          widgetId: "heroBanner",
          colSpan: 12,
          visible: true,
        }}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "tenantCommandCenter.settings.chartTypeLine" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "common.save" }));
    expect(onSave).toHaveBeenCalledWith("widget-hero", {
      customTitle: undefined,
      colSpan: 12,
    });
    expect("settings" in onSave.mock.calls[0][1]).toBe(false);
  });
});
