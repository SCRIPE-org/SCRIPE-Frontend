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
