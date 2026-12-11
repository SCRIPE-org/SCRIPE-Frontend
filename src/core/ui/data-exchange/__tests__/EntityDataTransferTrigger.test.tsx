import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DATA_TRANSFER_PERMISSIONS } from "@core/common/types/permissions";

const mockPermissions = new Set<string>();
const mockDownloadTemplateFile = vi.fn();
const mockExportToFile = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (perm?: string) => (!perm ? true : mockPermissions.has(perm)),
}));

vi.mock("@core/di", () => ({
  getCoreContainer: () => ({
    dataExchangeRepository: {
      downloadTemplateFile: mockDownloadTemplateFile,
      exportToFile: mockExportToFile,
    },
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: vi.fn(),
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    t: (key: string) => key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    badgeStyle: "pill",
    cardStyle: "default",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

vi.mock("@core/data-exchange/presentation/components/DataExchangeStudioOverlay", () => ({
  DataExchangeStudioOverlay: ({ open, entityKey }: { open: boolean; entityKey: string }) =>
    open ? <div data-testid="mock-studio-overlay">{entityKey}</div> : null,
}));

import { EntityDataTransferTrigger } from "../EntityDataTransferTrigger";

describe("EntityDataTransferTrigger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPermissions.clear();
    mockDownloadTemplateFile.mockResolvedValue(undefined);
    mockExportToFile.mockResolvedValue(undefined);
  });

  it("renders null when user lacks template, export, and import permissions", () => {
    const { container } = render(<EntityDataTransferTrigger entityKey="crm.lead" />);
    expect(container.firstChild).toBeNull();
  });

  it("shows only permitted actions when partial permissions are granted", () => {
    mockPermissions.add(DATA_TRANSFER_PERMISSIONS.DATATRANSFER_JOBS_VIEW);

    render(<EntityDataTransferTrigger entityKey="crm.lead" defaultOpen={true} />);

    expect(screen.getByTestId("entity-dx-template-crm.lead")).toBeInTheDocument();
    expect(screen.queryByTestId("entity-dx-excel-crm.lead")).toBeNull();
    expect(screen.queryByTestId("entity-dx-csv-crm.lead")).toBeNull();
    expect(screen.queryByTestId("entity-dx-import-crm.lead")).toBeNull();
  });

  it("triggers template, Excel, CSV exports with search/filters, and opens Import Wizard", async () => {
    mockPermissions.add("crm.leads.template");
    mockPermissions.add("crm.leads.export");
    mockPermissions.add("crm.leads.import");

    render(
      <EntityDataTransferTrigger
        entityKey="crm.lead"
        templatePermission="crm.leads.template"
        exportPermission="crm.leads.export"
        importPermission="crm.leads.import"
        activeSearch="ahly"
        activeFilters={{ stage: "Qualified" }}
        defaultOpen={true}
      />,
    );

    const reopenMenu = () => {
      const trigger = screen.getByTestId("entity-dx-trigger-crm.lead");
      fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
      fireEvent.click(trigger);
    };

    fireEvent.click(screen.getByTestId("entity-dx-template-crm.lead"));
    await waitFor(() => {
      expect(mockDownloadTemplateFile).toHaveBeenCalledWith({
        entityKey: "crm.lead",
        format: "xlsx",
        locale: "en",
        multiSheet: false,
      });
    });

    reopenMenu();
    fireEvent.click(await screen.findByTestId("entity-dx-excel-crm.lead"));
    await waitFor(() => {
      expect(mockExportToFile).toHaveBeenCalledWith({
        entityKey: "crm.lead",
        format: "xlsx",
        locale: "en",
        search: "ahly",
        filters: { stage: "Qualified" },
      });
    });

    reopenMenu();
    fireEvent.click(await screen.findByTestId("entity-dx-csv-crm.lead"));
    await waitFor(() => {
      expect(mockExportToFile).toHaveBeenCalledWith({
        entityKey: "crm.lead",
        format: "csv",
        locale: "en",
        search: "ahly",
        filters: { stage: "Qualified" },
      });
    });

    reopenMenu();
    fireEvent.click(await screen.findByTestId("entity-dx-import-crm.lead"));
    expect(screen.getByTestId("mock-studio-overlay")).toHaveTextContent("crm.lead");
    expect(mockToastSuccess).toHaveBeenCalledTimes(3);
  });

  it("surfaces error toast when export fails", async () => {
    mockPermissions.add(DATA_TRANSFER_PERMISSIONS.DATATRANSFER_JOBS_MANAGE);
    mockExportToFile.mockRejectedValueOnce(new Error("Quota exceeded"));

    render(<EntityDataTransferTrigger entityKey="venue.booking" defaultOpen={true} />);

    fireEvent.click(screen.getByTestId("entity-dx-excel-venue.booking"));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith({
        title: "dataExchange.trigger.actionFailed",
        description: "Quota exceeded",
      });
    });
  });

  it("contains zero @modules/* imports (FE-002 modular isolation)", () => {
    const filesToCheck = [
      "EntityDataTransferTrigger.tsx",
      "ReportExportDialog.tsx",
      "useReportExport.ts",
      "types.ts",
      "index.ts",
    ];
    for (const file of filesToCheck) {
      const source = readFileSync(resolve(__dirname, "..", file), "utf-8");
      expect(source).not.toMatch(/(?:from|import\()\s*["']@modules\//);
    }
  });
});
