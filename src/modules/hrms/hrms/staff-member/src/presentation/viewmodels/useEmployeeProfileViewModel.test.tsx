import { render, screen } from "@testing-library/react";
import { EmployeeContractsAndPersonalDialogs } from "../components/profile/EmployeeContractsAndPersonalDialogs";
import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi } from "vitest";
import { StaffMember } from "../../domain/entities/StaffMember";
import { useEmployeeProfileViewModel } from "./useEmployeeProfileViewModel";
import { en } from "../../../locales/staff-member.en";
import { ar } from "../../../locales/staff-member.ar";

const repo = vi.hoisted(() => ({
  upsert: vi.fn(),
  getHistory: vi.fn().mockResolvedValue([{ id: "change" }]),
  getById: vi.fn(),
  update: vi.fn(),
  getBranchOptions: vi.fn().mockResolvedValue([]),
  getJobDefinitionOptions: vi.fn().mockResolvedValue([]),
  getJobGradeOptions: vi.fn().mockResolvedValue([]),
  getManagerOptions: vi.fn().mockResolvedValue([]),
  getDepartmentOptions: vi.fn().mockResolvedValue([]),
}));
vi.mock("../../../../di", () => ({
  hrmsContainer: {
    staffMemberRepository: repo,
    personalRecordRepository: {
      getByStaffMemberId: vi
        .fn()
        .mockResolvedValue({ isMasked: true, nationalId: "***", iban: "***" }),
      upsert: repo.upsert,
    },
    employmentContractRepository: {
      getByStaffMemberId: vi.fn().mockResolvedValue([{ id: "contract" }]),
    },
    staffDocumentRepository: {
      getByStaffMemberId: vi.fn().mockResolvedValue([{ id: "document" }]),
    },
    leaveRepository: {
      getStaffLeaveBalance: vi.fn().mockResolvedValue({ year: 2026 }),
      getLeaveRequests: vi.fn().mockResolvedValue({ items: [{ id: "leave" }] }),
      getLeaveTypes: vi.fn().mockResolvedValue([]),
    },
    compensationRepository: { getStaffCompensation: vi.fn().mockResolvedValue({ id: "pay" }) },
    compensationComponentRepository: {
      getStaffComponentsSummary: vi.fn().mockResolvedValue({ id: "components" }),
    },
  },
}));
vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-a",
}));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({}) }));
let language: "ar" | "en" = "en";
function translate(key: string) {
  return key
    .split(".")
    .reduce<unknown>(
      (value, segment) => (value as Record<string, unknown>)?.[segment],
      language === "en" ? en : ar,
    );
}
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ language, t: translate }) }));
function staff(fullName: string) {
  return new StaffMember({ id: "shared", isActive: true, createdAt: "2025-01-01", fullName });
}
function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  repo.getById.mockResolvedValue(staff("Original"));
  const view = renderHook(() => useEmployeeProfileViewModel("shared"), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { ...view, client };
}
describe("employee profile", () => {
  it("only patches the current tenant's directory when employee IDs coincide", async () => {
    const { client, result } = mount();
    await waitFor(() => expect(result.current.employee?.fullName).toBe("Original"));
    const key = ["employees", "tenant-a", 1],
      other = ["employees", "tenant-b", 1];
    client.setQueryData(key, { items: [staff("Original")] });
    const untouched = client.setQueryData(other, { items: [staff("Unrelated")] });
    act(() => result.current.setFormData((form) => ({ ...form, fullName: "Edited" })));
    await act(() => result.current.handleSave());
    expect(result.current.saveError).toBeNull();
    expect(client.getQueryData<{ items: StaffMember[] }>(key)?.items[0]?.fullName).toBe("Edited");
    expect(client.getQueryData(other)).toBe(untouched);
  });
  it("ignores a stale department response after the edit branch changes", async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    let resolveOld!: (items: { id: string; name: string }[]) => void;
    repo.getDepartmentOptions
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValueOnce([{ id: "new", name: "New" }]);
    act(() => {
      result.current.setIsEditOpen(true);
      result.current.handleBranchChange("old");
    });
    act(() => result.current.handleBranchChange("new"));
    await waitFor(() => expect(result.current.departments[0]?.id).toBe("new"));
    await act(async () => resolveOld([{ id: "old", name: "Old" }]));
    expect(result.current.departments[0]?.id).toBe("new");
  });
  it("retains unsaved edits on a language change and uses the matching validation copy", async () => {
    const { result, rerender } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    act(() =>
      result.current.setFormData((form) => ({ ...form, fullName: "", email: "draft@example.org" })),
    );
    await act(() => result.current.handleSave());
    expect(result.current.saveError).toBe("Full Legal Name is required.");
    try {
      language = "ar";
      rerender();
      await act(() => result.current.handleSave());
      expect(result.current.saveError).toBe("الاسم القانوني الكامل مطلوب.");
      expect(result.current.formData.email).toBe("draft@example.org");
      await act(() => result.current.handleExecuteTransfer());
      expect(result.current.actionError).toBe(ar.staffMember.profileErrors.targetBranch);
    } finally {
      language = "en";
    }
  });
  it("keeps the newest profile and draft when reloads finish out of order", async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    let resolveOld!: (data: StaffMember) => void;
    repo.getById
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValueOnce(staff("Latest"));
    let first!: Promise<void>;
    act(() => {
      first = result.current.loadEmployee();
    });
    await act(() => result.current.loadEmployee());
    await act(async () => {
      resolveOld(staff("Stale"));
      await first;
    });
    expect(result.current.employee?.fullName).toBe("Latest");
    expect(result.current.formData.fullName).toBe("Latest");
  });
  it("loads history only when selected and supports a manual refresh", async () => {
    repo.getHistory.mockClear();
    const { result, client } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    expect(repo.getHistory).not.toHaveBeenCalled();
    act(() => result.current.setActiveTab("history"));
    await waitFor(() => expect(result.current.history).toHaveLength(1));
    expect(client.getQueryData(["hrms", "tenant-a", "employee-history", "shared"])).toEqual([
      { id: "change" },
    ]);
    await act(() => result.current.loadHistory());
    expect(repo.getHistory).toHaveBeenCalledTimes(2);
  });

  it("loads each tab on demand and protects masked personal values", async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    expect(result.current.contracts).toEqual([]);
    expect(result.current.personalRecord).toBeNull();
    act(() => result.current.setActiveTab("contracts"));
    await waitFor(() => expect(result.current.contracts).toEqual([{ id: "contract" }]));
    act(() => result.current.setActiveTab("personal"));
    await waitFor(() => expect(result.current.personalRecord?.isMasked).toBe(true));
    act(() => result.current.openEditPersonal());
    expect(result.current.editPersonalForm.nationalId).toBe("");
    expect(result.current.editPersonalForm.iban).toBe("");
    act(() => result.current.setEditPersonalForm((form) => ({ ...form, iban: "***" })));
    await act(() => result.current.handleSavePersonal());
    expect(result.current.personalSaveError).toBe(en.staffMember.profileErrors.masked);
    expect(repo.upsert).not.toHaveBeenCalled();
    act(() => result.current.setActiveTab("documents"));
    await waitFor(() => expect(result.current.documents).toEqual([{ id: "document" }]));
    act(() => result.current.setActiveTab("leaves"));
    await waitFor(() => expect(result.current.leaveRequests).toEqual([{ id: "leave" }]));
    expect(result.current.compensationSummary).toBeNull();
    act(() => result.current.setActiveTab("compensation"));
    await waitFor(() => expect(result.current.compensationSummary).toEqual({ id: "pay" }));
    expect(result.current.compensationComponentsSummary).toEqual({ id: "components" });
  });
  it("does not re-fetch an employee under a new scope after unmount during a save", async () => {
    const { result, unmount } = mount();
    await waitFor(() => expect(result.current.employee).toBeTruthy());
    let finish!: () => void;
    repo.update.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    let save!: Promise<void>;
    act(() => {
      save = result.current.handleSave();
    });
    unmount();
    repo.getById.mockClear();
    finish();
    await save;
    expect(repo.getById).not.toHaveBeenCalled();
  });

  it.each(["en", "ar"] as const)(
    "opens each employee dialog with the %s dictionary",
    async (locale) => {
      language = locale;
      const dict = (locale === "ar" ? ar : en).staffMember;
      const { result } = mount();
      try {
        await waitFor(() => expect(result.current.employee).toBeTruthy());
        const ui = render(<EmployeeContractsAndPersonalDialogs vm={result.current} />);
        for (const [toggle, title] of [
          [result.current.setIsCreateContractOpen, dict.contracts.createTitle],
          [result.current.setIsRenewContractOpen, dict.contracts.renewTitle],
          [result.current.setIsTerminateContractOpen, dict.contracts.terminateTitle],
          [result.current.setIsEditPersonalOpen, dict.profile.editPersonalButton],
          [result.current.setIsUploadDocOpen, dict.documentsSection.uploadModalTitle],
        ] as const) {
          act(() => toggle(true));
          ui.rerender(<EmployeeContractsAndPersonalDialogs vm={result.current} />);
          expect(title).toBeTruthy();
          expect(screen.getByRole("dialog", { name: title })).toBeTruthy();
          act(() => toggle(false));
          ui.rerender(<EmployeeContractsAndPersonalDialogs vm={result.current} />);
          expect(screen.queryByRole("dialog")).toBeNull();
        }
      } finally {
        language = "en";
      }
    },
  );
});
