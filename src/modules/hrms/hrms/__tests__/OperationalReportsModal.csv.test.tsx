import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { OperationalReportsModal } from "../overview/src/presentation/components/OperationalReportsModal";
import {
  ExpiringContractItem,
  WorkforceCensusItem,
} from "../overview/src/domain/entities/HrmsOverview";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

describe("OperationalReportsModal CWE-1236 CSV neutralization", () => {
  let lastBlobText = "";

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    lastBlobText = "";
    const OriginalBlob = globalThis.Blob;
    vi.spyOn(globalThis, "Blob").mockImplementation(function (
      parts?: BlobPart[],
      options?: BlobPropertyBag,
    ) {
      lastBlobText = (parts || []).map((p) => String(p)).join("");
      return new OriginalBlob(parts, options);
    } as unknown as typeof Blob);

    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-csv");
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("neutralizes formula injection payloads and quotes embedded commas in census and contract exports", () => {
    render(
      <OperationalReportsModal
        isOpen
        onClose={() => {}}
        activeTab="workforce"
        onTabChange={() => {}}
        censusData={{
          totalCount: 1,
          page: 1,
          pageSize: 20,
          items: [
            new WorkforceCensusItem({
              staffMemberId: "enc-1",
              employeeCode: "=SUM(A1:A2)",
              fullName: 'Alice "Cmd", +cmd|calc',
              jobTitle: "\u202E=1+1",
              jobGradeName: "-2+3",
              homeBranchName: '@HYPERLINK("http://evil")',
              primaryDepartmentName: "IT",
              primaryDepartmentNameEn: "IT",
              primaryDepartmentNameAr: "IT",
              hireDate: "2026-01-01",
              status: "Active",
            }),
          ],
        }}
        isLoadingCensus={false}
        censusPage={1}
        censusSearch=""
        onSearchChange={() => {}}
        censusStatus=""
        onStatusChange={() => {}}
        onCensusPageChange={() => {}}
        contractsData={{
          totalCount: 1,
          page: 1,
          pageSize: 20,
          items: [
            new ExpiringContractItem({
              contractId: "c-1",
              staffMemberId: "enc-1",
              contractNumber: "=1+1",
              staffName: "+cmd|' /C calc'!A0",
              contractType: "FullTime",
              startDate: "2025-01-01",
              endDate: "2026-12-31",
              daysRemaining: 28,
              status: "Active",
            }),
          ],
        }}
        isLoadingContracts={false}
        contractsPage={1}
        contractsDaysAhead={60}
        onDaysAheadChange={() => {}}
        onContractsPageChange={() => {}}
      />,
    );

    const exportBtn = screen.getByRole("button", { name: /exportCsv/i });
    fireEvent.click(exportBtn);

    expect(lastBlobText).toContain('"\'=SUM(A1:A2)"');
    expect(lastBlobText).toContain('"\'\u202E=1+1"');
    expect(lastBlobText).toContain('"\'-2+3"');
    expect(lastBlobText).toContain('"\'@HYPERLINK(""http://evil"")"');
    expect(lastBlobText).toContain('"Alice ""Cmd"", +cmd|calc"');
    vi.advanceTimersByTime(1000);
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-csv");
    vi.useRealTimers();
  });
});
