import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SubmitLeaveRequestModal } from "./SubmitLeaveRequestModal";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { CalculateWorkingDaysResponse } from "../../domain/interfaces/ILeaveService";
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", t: (key: string) => key, direction: "ltr" }),
}));
vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ inputStyle: "default" }),
}));
vi.mock("../../../../shared/components/StaffMemberSearchPicker", () => ({
  StaffMemberSearchPicker: ({
    value,
    onChange,
    "aria-label": ariaLabel,
  }: {
    value: string;
    onChange: (v: string) => void;
    "aria-label"?: string;
  }) => (
    <input
      data-testid="staff-search-picker"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));
it("prevents submitting the previous range's working days during recalculation", async () => {
  const submit = vi.fn();
  const pending = Promise.withResolvers<CalculateWorkingDaysResponse>();
  const calculate = vi
    .fn()
    .mockResolvedValueOnce({ workingDaysCount: 2 })
    .mockReturnValueOnce(pending.promise);
  const type = { id: "annual", isActive: true, nameEn: "Annual", code: "AN" } as LeaveType;
  render(
    <SubmitLeaveRequestModal
      isOpen
      onClose={vi.fn()}
      onSubmit={submit}
      isLoading={false}
      initialStaffMemberId="staff"
      leaveTypes={[type]}
      onCalculateWorkingDays={calculate}
    />,
  );
  const dates = document.querySelectorAll('input[type="date"]');
  const change = (input: Element, value: string) => fireEvent.change(input, { target: { value } });
  change(screen.getByPlaceholderText("leaves.modals.submitRequest.reasonPlaceholder"), "holiday");
  change(dates[0], "2027-03-01");
  change(dates[1], "2027-03-02");
  const save = screen.getByRole<HTMLButtonElement>("button", {
    name: "leaves.modals.submitRequest.submit",
  });
  await waitFor(() => expect(calculate).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(save.disabled).toBe(false));
  change(dates[1], "2027-03-08");
  expect(save.disabled).toBe(true);
  fireEvent.submit(save.closest("form")!);
  expect(submit).not.toHaveBeenCalled();
  await act(async () => {
    pending.resolve({ workingDaysCount: 5 } as CalculateWorkingDaysResponse);
    await pending.promise;
  });
  fireEvent.click(save);
  expect(submit).toHaveBeenCalledWith(
    expect.objectContaining({
      staffMemberId: "staff",
      leaveTypeId: "annual",
      totalDays: 5,
      endDate: "2027-03-08",
    }),
  );
});

it("falls back to calendar days when employee has no assigned work schedule", async () => {
  const submit = vi.fn();
  const calculate = vi.fn().mockResolvedValue({
    staffMemberId: "emp-1",
    startDate: "2027-03-01",
    endDate: "2027-03-03",
    workingDaysCount: 0,
    calendarDays: 3,
    restDaysCount: 0,
    holidaysCount: 0,
    hasAssignedSchedule: false,
    requiresReview: true,
    reviewReason: "No active work schedule assigned.",
    breakdown: [],
  } satisfies CalculateWorkingDaysResponse);
  const type = { id: "annual", isActive: true, nameEn: "Annual", code: "AN" } as LeaveType;
  render(
    <SubmitLeaveRequestModal
      isOpen
      onClose={vi.fn()}
      onSubmit={submit}
      isLoading={false}
      leaveTypes={[type]}
      onCalculateWorkingDays={calculate}
    />,
  );
  fireEvent.change(screen.getByTestId("staff-search-picker"), { target: { value: "emp-1" } });
  const dates = document.querySelectorAll('input[type="date"]');
  fireEvent.change(dates[0], { target: { value: "2027-03-01" } });
  fireEvent.change(dates[1], { target: { value: "2027-03-03" } });
  fireEvent.change(screen.getByPlaceholderText("leaves.modals.submitRequest.reasonPlaceholder"), {
    target: { value: "Personal" },
  });
  const save = screen.getByRole<HTMLButtonElement>("button", {
    name: "leaves.modals.submitRequest.submit",
  });
  await waitFor(() => expect(calculate).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(save.disabled).toBe(false));
  fireEvent.click(save);
  expect(submit).toHaveBeenCalledWith(
    expect.objectContaining({
      staffMemberId: "emp-1",
      totalDays: 3,
    }),
  );
});

it("renders localized DD/MM/YYYY DatePicker comboboxes without visible native date inputs", () => {
  const type = { id: "annual", isActive: true, nameEn: "Annual", code: "AN" } as LeaveType;
  render(
    <SubmitLeaveRequestModal
      isOpen
      onClose={vi.fn()}
      onSubmit={vi.fn()}
      isLoading={false}
      leaveTypes={[type]}
      onCalculateWorkingDays={vi.fn(async () => ({ workingDaysCount: 1 }) as CalculateWorkingDaysResponse)}
    />,
  );

  const visibleNativeDates = document.querySelectorAll('input[type="date"]:not(.sr-only)');
  expect(visibleNativeDates.length).toBe(0);

  const pickers = screen.getAllByRole("combobox");
  expect(pickers.length).toBeGreaterThanOrEqual(2);
});
