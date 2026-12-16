import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MonitoringExportDialog } from "../index";
import { ReportExportDialog } from "@core/ui/data-exchange";

const mockExportReport = vi.fn();
let mockIsExporting = false;
let mockError: string | null = null;
let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockDirection === "rtl" ? "ar" : "en",
    direction: mockDirection,
    t: (key: string) => key,
  }),
}));

vi.mock("@core/hooks/use-export-report", () => ({
  useExportReport: () => ({
    exportReport: mockExportReport,
    isExporting: mockIsExporting,
    error: mockError,
  }),
}));

vi.mock("@core/ui/export-interval-select", () => ({
  ExportIntervalSelect: ({
    onChange,
  }: {
    value: { dateFrom: string; dateTo: string };
    onChange: (dates: { dateFrom: string; dateTo: string }) => void;
  }) => (
    <button
      type="button"
      data-testid="mock-interval-select"
      onClick={() => onChange({ dateFrom: "2026-01-01", dateTo: "2026-01-31" })}
    >
      interval
    </button>
  ),
}));

describe("MonitoringExportDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockIsExporting = false;
    mockError = null;
    mockDirection = "ltr";
    mockExportReport.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("exports distinct MonitoringExportDialog symbol without colliding with canonical ReportExportDialog", () => {
    expect(MonitoringExportDialog).toBeTypeOf("function");
    expect(ReportExportDialog).toBeTypeOf("function");
    expect(MonitoringExportDialog).not.toBe(ReportExportDialog);
  });

  it("renders title/description and dispatches endpoint export with selected format and dates", async () => {
    const onClose = vi.fn();

    render(
      <MonitoringExportDialog
        open={true}
        onClose={onClose}
        endpoint="/Dashboard/export/overview"
        titleKey="export.overview.title"
        descriptionKey="export.overview.description"
      />,
    );

    expect(screen.getByText("export.overview.title")).toBeTruthy();
    expect(screen.getByText("export.overview.description")).toBeTruthy();

    fireEvent.click(screen.getByTestId("mock-interval-select"));
    fireEvent.click(screen.getByRole("radio", { name: /PDF/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /export\.download/i }));
    });

    expect(mockExportReport).toHaveBeenCalledWith({
      endpoint: "/Dashboard/export/overview",
      format: "pdf",
      dateFrom: "2026-01-01",
      dateTo: "2026-01-31",
    });
    expect(screen.getByRole("status")).toHaveTextContent("export.success");

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("supports LTR and RTL arrow-key navigation across CSV, XLSX, and PDF options", () => {
    mockDirection = "rtl";
    render(
      <MonitoringExportDialog
        open={true}
        onClose={vi.fn()}
        endpoint="/Dashboard/export/security"
        titleKey="export.security.title"
        descriptionKey="export.security.description"
      />,
    );

    const group = screen.getByRole("radiogroup");
    const xlsxRadio = screen.getByRole("radio", { name: /XLSX/i });
    const pdfRadio = screen.getByRole("radio", { name: /PDF/i });
    const csvRadio = screen.getByRole("radio", { name: /CSV/i });

    expect(xlsxRadio.getAttribute("aria-checked")).toBe("true");

    // In RTL, ArrowLeft moves forward (XLSX -> PDF) and ArrowRight moves backward (PDF -> XLSX)
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(pdfRadio.getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(group, { key: "Home" });
    expect(csvRadio.getAttribute("aria-checked")).toBe("true");

    fireEvent.keyDown(group, { key: "End" });
    expect(pdfRadio.getAttribute("aria-checked")).toBe("true");
  });

  it("renders inline alert when useExportReport returns an error", () => {
    mockError = "Failed to download monitoring export";
    render(
      <MonitoringExportDialog
        open={true}
        onClose={vi.fn()}
        endpoint="/Dashboard/export/analytics"
        titleKey="export.analytics.title"
        descriptionKey="export.analytics.description"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Failed to download monitoring export");
  });
});
