import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { FirstTimeSetupWizard } from "./FirstTimeSetupWizard";
import type { FirstTimeSetupInput } from "../../domain/entities/ResourceWorkspaceItem";

const scope = vi.hoisted(() => ({ tenantScope: "tenant-a:user", isScopeReady: true }));
vi.mock("@core/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@core/cache")>()),
  useModuleQueryScope: () => scope,
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    t: (k: string, o?: { defaultValue?: string }) => o?.defaultValue || k,
  }),
}));
const onOpenChange = vi.fn();
function wizard(onSubmit: (input: FirstTimeSetupInput) => Promise<boolean>) {
  return (
    <FirstTimeSetupWizard open onOpenChange={onOpenChange} submitting={false} onSubmit={onSubmit} />
  );
}
function next() {
  fireEvent.click(screen.getByText("Next Step"));
}
function submit() {
  fireEvent.click(screen.getByText("Complete Setup & Publish"));
}
beforeEach(() => {
  sessionStorage.clear();
  scope.tenantScope = "tenant-a:user";
});
afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});
it("retains per-court progress and a zero price through a refresh", async () => {
  const first = vi.fn(async (input: FirstTimeSetupInput) => {
    input.courtItems!.forEach((item, i) =>
      Object.assign(item, {
        resourceId: "res-" + i,
        success: i !== 1,
        isCalendarSaved: true,
        stepFailed: i === 1 ? "publish" : undefined,
      }),
    );
    return false;
  });
  const { unmount } = render(wizard(first));
  next();
  next();
  fireEvent.change(screen.getByDisplayValue("800"), { target: { value: "0" } });
  submit();
  await screen.findByText("resources.wizard.partialSetupError");
  unmount();
  const second = vi.fn(async (_input: FirstTimeSetupInput) => true);
  render(wizard(second));
  expect(screen.getByDisplayValue("0")).toBeInTheDocument();
  fireEvent.click(screen.getByText("resources.wizard.retryFailed"));
  submit();
  await waitFor(() => expect(second).toHaveBeenCalledTimes(1));
  expect(second.mock.calls[0][0].courtItems).toEqual([
    expect.objectContaining({
      resourceId: "res-1",
      isCalendarSaved: true,
      priceIntentKey: first.mock.calls[0][0].courtItems![1].priceIntentKey,
    }),
  ]);
});
it("clears the previous workspace's unsaved facility when changing tenant", () => {
  const save = vi.fn(async () => true);
  const { rerender } = render(wizard(save));
  fireEvent.change(screen.getByDisplayValue("Nasr City"), { target: { value: "private club" } });
  scope.tenantScope = "tenant-b:user";
  rerender(wizard(save));
  expect(screen.queryByDisplayValue("private club")).toBeNull();
});
it("shows a draft confirmation without claiming publication when storage is unavailable", async () => {
  const save = vi.fn(async () => true);
  render(wizard(save));
  next();
  next();
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
    throw Error("storage disabled");
  });
  fireEvent.click(screen.getByText("Save as Draft"));
  expect(await screen.findByText("resources.wizard.draftReadyTitle")).toBeInTheDocument();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ publishImmediately: false }));
  expect(screen.queryByText("Your Venue is Ready!")).toBeNull();
});
it("restores the time zone and custom hours after an interrupted submission", async () => {
  const first = vi.fn(async (_input: FirstTimeSetupInput) => false);
  const { unmount } = render(wizard(first));
  next();
  next();
  submit();
  await screen.findByText("resources.wizard.partialSetupError");
  const key = Object.keys(sessionStorage).find((k) => k.startsWith("scripe_venue_wizard_draft:"))!;
  const draft = JSON.parse(sessionStorage.getItem(key)!);
  sessionStorage.setItem(
    key,
    JSON.stringify({
      ...draft,
      timeZoneId: "Asia/Riyadh",
      isOpen247: false,
      opensAt: "08:15",
      closesAt: "18:45",
    }),
  );
  unmount();
  const second = vi.fn(async (_input: FirstTimeSetupInput) => true);
  render(wizard(second));
  submit();
  await waitFor(() =>
    expect(second).toHaveBeenCalledWith(
      expect.objectContaining({
        timeZoneId: "Asia/Riyadh",
        customWorkingHours: expect.objectContaining({ opensAt: "08:15", closesAt: "18:45" }),
      }),
    ),
  );
});
it("keeps a changed price separate from a previously completed price intent", async () => {
  const first = vi.fn(async (input: FirstTimeSetupInput) => {
    input.courtItems![0].isPriceConfigured = true;
    return false;
  });
  const { unmount } = render(wizard(first));
  next();
  next();
  submit();
  await screen.findByText("resources.wizard.partialSetupError");
  unmount();
  const second = vi.fn(async (_input: FirstTimeSetupInput) => true);
  render(wizard(second));
  fireEvent.change(screen.getByDisplayValue("800"), { target: { value: "915" } });
  submit();
  await waitFor(() => expect(second).toHaveBeenCalledTimes(1));
  const updated = second.mock.calls[0][0].courtItems![0];
  expect(updated.priceIntentKey).not.toEqual(first.mock.calls[0][0].courtItems![0].priceIntentKey);
  expect(updated.isPriceConfigured).toBe(false);
});
