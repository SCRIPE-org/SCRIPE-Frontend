import { render, screen } from "@testing-library/react";
import { EmployeeContractsAndPersonalDialogs } from "../components/profile/EmployeeContractsAndPersonalDialogs";
import { EmployeeLifecycleDialogs } from "../components/profile/EmployeeLifecycleDialogs";
import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi } from "vitest";
import { StaffMember } from "../../domain/entities/StaffMember";
import { useEmployeeProfileViewModel } from "./useEmployeeProfileViewModel";
import { en } from "../../../locales/staff-member.en";
import { ar } from "../../../locales/staff-member.ar";

const toastSuccess = vi.hoisted(() => vi.fn());
const repo = vi.hoisted(() => ({
  upsert: vi.fn(),
  getHistory: vi.fn().mockResolvedValue([{ id: "change" }]),
  getById: vi.fn(),
  update: vi.fn(),
  transfer: vi.fn(),
  changeJob: vi.fn(),
  changeManager: vi.fn(),
  evaluateProbation: vi.fn(),
  terminate: vi.fn(),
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
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: toastSuccess }),
}));
let language: "ar" | "en" = "en";
function translate(key: string) {
  return key
    .split(".")
    .reduce<unknown>(
      (value, segment) => (value as Record<string, unknown>)?.[segment],
      language === "en" ? en : ar,
    );
}
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language, direction: language === "ar" ? "rtl" : "ltr", t: translate }),
}));
vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    calendarStyle: "default",
    datePickerStyle: "default",
    borderRadius: "default",
    inputStyle: "default",
    buttonStyle: "default",
    animationLevel: "default",
  }),
}));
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

  it("omits hireDate when editing only fullName and sends UTC-midnight ISO when explicitly changed", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const originalHireDate = "2026-12-26T00:00:00.000Z";
    repo.getById.mockResolvedValue(
      new StaffMember({
        id: "emp-11",
        isActive: true,
        createdAt: "2026-12-26T00:00:00.000Z",
        fullName: "Ahmed HRMS Test Updated",
        hireDate: originalHireDate,
      }),
    );
    repo.update.mockResolvedValue(undefined);

    const { result } = renderHook(() => useEmployeeProfileViewModel("emp-11"), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    await waitFor(() => expect(result.current.employee?.hireDate).toBe(originalHireDate));

    // Name-only edit omits hireDate so backend preserves persisted value
    act(() => result.current.setFormData((form) => ({ ...form, fullName: "Ahmed Renamed" })));
    await act(() => result.current.handleSave());
    const nameOnlyPayload = repo.update.mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(nameOnlyPayload.fullName).toBe("Ahmed Renamed");
    expect(Object.prototype.hasOwnProperty.call(nameOnlyPayload, "hireDate")).toBe(false);

    // Explicit hire date change sends UTC-midnight ISO via fromDateInputValue
    act(() => result.current.setFormData((form) => ({ ...form, hireDate: "2026-12-28" })));
    await act(() => result.current.handleSave());
    const dateChangedPayload = repo.update.mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(dateChangedPayload.hireDate).toBe("2026-12-28T00:00:00.000Z");
  });

  it.each([
    ["en", "26/12/2026"],
    ["ar", new Intl.DateTimeFormat("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(2026, 11, 26))],
  ] as const)(
    "renders Edit Employee hire date with localized DatePicker (%s -> %s)",
    async (locale, expected) => {
      language = locale;
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
      });
      repo.getById.mockResolvedValue(
        new StaffMember({
          id: "emp-11",
          isActive: true,
          createdAt: "2026-12-26T00:00:00.000Z",
          fullName: "Ahmed HRMS Test Updated",
          hireDate: "2026-12-26T00:00:00.000Z",
        }),
      );
      const { result } = renderHook(() => useEmployeeProfileViewModel("emp-11"), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
      });
      try {
        await waitFor(() => expect(result.current.employee).toBeTruthy());
        act(() => result.current.openEditModal());
        render(<EmployeeLifecycleDialogs vm={result.current} />);
        const trigger = document.getElementById("edit-hire-date")!;
        expect(trigger).toBeTruthy();
        expect(trigger.getAttribute("role")).toBe("combobox");
        expect(trigger.textContent).toContain(expected);
        expect(trigger.textContent).not.toMatch(/Dec/i);
      } finally {
        language = "en";
      }
    },
  );

  it.each(["en", "ar"] as const)(
    "renders all five lifecycle dialogs localized in %s with DD/MM/YYYY DatePickers and zero English leaks in Arabic",
    async (locale) => {
      language = locale;
      const dict = (locale === "ar" ? ar : en).staffMember.profile;
      const expectedDate =
        locale === "ar"
          ? new Intl.DateTimeFormat("ar-EG", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            }).format(new Date(2026, 11, 26))
          : "26/12/2026";
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
      });
      repo.getById.mockResolvedValue(
        new StaffMember({
          id: "emp-11",
          isActive: true,
          createdAt: "2026-12-26T00:00:00.000Z",
          fullName: "Ahmed HRMS Test Updated",
          hireDate: "2026-12-26T00:00:00.000Z",
        }),
      );
      const { result } = renderHook(() => useEmployeeProfileViewModel("emp-11"), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
      });
      try {
        await waitFor(() => expect(result.current.employee).toBeTruthy());
        act(() => {
          result.current.setTransferForm((f) => ({ ...f, effectiveDate: "2026-12-26" }));
          result.current.setJobChangeForm((f) => ({ ...f, effectiveDate: "2026-12-26" }));
          result.current.setManagerChangeForm((f) => ({ ...f, effectiveDate: "2026-12-26" }));
          result.current.setProbationForm((f) => ({
            ...f,
            outcome: "Extended",
            newProbationEndDate: "2026-12-26",
          }));
          result.current.setTerminateForm((f) => ({ ...f, endDate: "2026-12-26" }));
        });

        const ui = render(<EmployeeLifecycleDialogs vm={result.current} />);
        const dialogs = [
          [result.current.setIsTransferOpen, dict.transferModalTitle, "transfer-effective-date"],
          [result.current.setIsJobChangeOpen, dict.jobChangeModalTitle, "job-effective-date"],
          [result.current.setIsManagerChangeOpen, dict.managerChangeModalTitle, "mgr-effective-date"],
          [result.current.setIsProbationOpen, dict.probationModalTitle, "probation-extended-date"],
          [result.current.setIsTerminateOpen, dict.terminateModalTitle, "terminate-date"],
        ] as const;

        for (const [toggle, title, dateId] of dialogs) {
          act(() => toggle(true));
          ui.rerender(<EmployeeLifecycleDialogs vm={result.current} />);
          const dialog = screen.getByRole("dialog", { name: title });
          expect(dialog).toBeTruthy();

          const dateTrigger = document.getElementById(dateId)!;
          expect(dateTrigger).toBeTruthy();
          expect(dateTrigger.getAttribute("role")).toBe("combobox");
          expect(dateTrigger.textContent).toContain(expectedDate);
          expect(dateTrigger.textContent).not.toMatch(/Dec/i);

          if (locale === "ar") {
            const text = dialog.textContent ?? "";
            for (const leaked of [
              "Change Job Definition",
              "Classify as Official Promotion",
              "Change Direct Manager",
              "Evaluate Probation Outcome",
              "Terminate Employment",
              "Processing...",
              "Update Position",
              "Assign Manager",
              "Save Evaluation",
              "Confirm Termination",
              "Select Job",
              "Select Grade",
              "Select Outcome",
              "Select Reason",
            ]) {
              expect(text).not.toContain(leaked);
            }
          }

          act(() => toggle(false));
          ui.rerender(<EmployeeLifecycleDialogs vm={result.current} />);
        }
      } finally {
        language = "en";
      }
    },
  );

  it("validates effective date, sends UTC-midnight ISO payloads, and fires localized success toasts", async () => {
    toastSuccess.mockClear();
    language = "ar";
    repo.transfer.mockResolvedValue(undefined);
    repo.changeJob.mockResolvedValue(undefined);
    repo.changeManager.mockResolvedValue(undefined);
    repo.evaluateProbation.mockResolvedValue(undefined);
    repo.terminate.mockResolvedValue(undefined);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    repo.getById.mockResolvedValue(
      new StaffMember({
        id: "emp-11",
        isActive: true,
        createdAt: "2026-12-26T00:00:00.000Z",
        fullName: "Ahmed HRMS Test Updated",
        hireDate: "2026-12-26T00:00:00.000Z",
      }),
    );
    const { result } = renderHook(() => useEmployeeProfileViewModel("emp-11"), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    try {
      await waitFor(() => expect(result.current.employee).toBeTruthy());

      // 1. Missing effectiveDate blocked on Change Job
      act(() => result.current.setJobChangeForm((f) => ({ ...f, effectiveDate: "" })));
      await act(() => result.current.handleExecuteJobChange());
      expect(result.current.actionError).toBe(ar.staffMember.profileErrors.effectiveDateRequired);
      expect(repo.changeJob).not.toHaveBeenCalled();

      // 2. Missing effectiveDate blocked on Change Manager
      act(() => result.current.setManagerChangeForm((f) => ({ ...f, effectiveDate: "" })));
      await act(() => result.current.handleExecuteManagerChange());
      expect(result.current.actionError).toBe(ar.staffMember.profileErrors.effectiveDateRequired);
      expect(repo.changeManager).not.toHaveBeenCalled();

      // 3. Missing effectiveDate blocked on Transfer
      act(() =>
        result.current.setTransferForm((f) => ({
          ...f,
          newHomeBranchId: "branch-1",
          effectiveDate: "",
        })),
      );
      await act(() => result.current.handleExecuteTransfer());
      expect(result.current.actionError).toBe(ar.staffMember.profileErrors.effectiveDateRequired);
      expect(repo.transfer).not.toHaveBeenCalled();

      // 4. Probation Extended without end date blocked
      act(() =>
        result.current.setProbationForm({
          outcome: "Extended",
          newProbationEndDate: "",
          notes: "",
        }),
      );
      await act(() => result.current.handleExecuteProbation());
      expect(result.current.actionError).toBe(ar.staffMember.profileErrors.probationEnd);
      expect(repo.evaluateProbation).not.toHaveBeenCalled();

      // 5. Valid Change Job submits UTC-midnight ISO and triggers Arabic success toast
      act(() =>
        result.current.setJobChangeForm((f) => ({
          ...f,
          newJobTitle: "Lead Engineer",
          effectiveDate: "2026-12-28",
          isPromotion: true,
        })),
      );
      await act(() => result.current.handleExecuteJobChange());
      expect(repo.changeJob).toHaveBeenCalledWith(
        "emp-11",
        expect.objectContaining({
          newJobTitle: "Lead Engineer",
          effectiveDate: "2026-12-28T00:00:00.000Z",
          isPromotion: true,
        }),
      );
      expect(toastSuccess).toHaveBeenCalledWith(ar.staffMember.profile.jobChangeSuccess);
    } finally {
      language = "en";
    }
  });
});
