import { render, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { TenantSubscriptionCard } from "./TenantSubscriptionCard";
import { en } from "../../../../locales/tenants.en";
import { ar } from "../../../../locales/tenants.ar";
const state = vi.hoisted(() => ({
  language: "en",
  suspend: vi.fn(),
  cancel: vi.fn(),
  receipt: vi.fn(),
  renew: vi.fn(),
  convert: vi.fn(),
  resume: vi.fn(),
  change: vi.fn(),
  currency: vi.fn(),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => {
    const isRtl = state.language === "ar";
    const labels: Record<string, unknown> = isRtl ? ar.tenant : en.tenant;
    return {
      language: state.language,
      isRtl,
      direction: isRtl ? "rtl" : "ltr",
      t: (key: string) => (key.startsWith("tenant.") ? (labels[key.slice(7)] ?? key) : key),
    };
  },
}));
vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ badgeStyle: "default" }),
}));
vi.mock("@core/hooks/useConvertedAmount", () => ({
  useConvertedAmount: () => ({ formatDisplay: (n: number, c: string) => n + " " + c }),
}));
vi.mock(
  "@modules/identity/tenants/src/presentation/viewmodels/useTenantSubscriptionViewModel",
  () => ({
    useTenantSubscriptionViewModel: (tenantId: string) => ({
      subscription: {
        id: tenantId,
        tenantId,
        editionId: "plan",
        editionName: "Club",
        type: "Monthly",
        status: "Active",
        startDate: "2026-01-01T00:00:00Z",
        currency: "EGP",
        totalAmount: 100,
      },
      isActive: true,
      canSuspend: true,
      canRenew: true,
      canConvertTrial: true,
      canResume: true,
      renewSubscription: state.renew,
      convertTrial: state.convert,
      resumeSubscription: state.resume,
      changeEdition: state.change,
      changeCurrency: state.currency,
      canCancel: true,
      availableEditions: [],
      changePlanPromotionsRaw: [],
      subscriptionHistory: [],
      daysRemaining: null,
      hasFallback: false,
      suspendSubscription: state.suspend,
      cancelSubscription: state.cancel,
      downloadReceipt: state.receipt,
    }),
  }),
);
describe.each(["en", "ar"])("Tenant subscription %s", (language) => {
  const labels = language === "ar" ? ar.tenant : en.tenant;
  beforeEach(() => {
    vi.clearAllMocks();
    state.language = language;
  });
  it("discards an open suspension draft when the tenant changes", () => {
    const view = render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.suspend));
    fireEvent.change(screen.getByPlaceholderText(labels.suspendReasonPlaceholder), {
      target: { value: "tenant A only" },
    });
    view.rerender(<TenantSubscriptionCard tenantId="b" />);
    expect(screen.queryByRole("dialog") === null).toBe(true);
    fireEvent.click(screen.getByText(labels.suspend));
    expect(screen.getByPlaceholderText(labels.suspendReasonPlaceholder)).toHaveValue("");
    expect(state.suspend).not.toHaveBeenCalled();
  });
  it.each([
    [labels.renew, labels.renew, state.renew, ["Monthly"]],
    [labels.convertTrial, labels.convertToPaid, state.convert, ["Monthly"]],
    [labels.resume, labels.confirmResume, state.resume, []],
    [
      labels.changePlan,
      "common.save",
      state.change,
      ["plan", "Monthly", "EGP", undefined, undefined],
    ],
  ] as const)("preserves the %s submission contract", (action, confirmation, handler, args) => {
    render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(action));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: confirmation }));
    expect(handler).toHaveBeenCalledExactlyOnceWith(...args);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("keeps the current currency disabled and receipt available", () => {
    render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.downloadReceipt));
    expect(state.receipt).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(labels.changeCurrency));
    expect(
      within(screen.getByRole("dialog")).getByRole("button", { name: labels.changeCurrency }),
    ).toBeDisabled();
    expect(state.currency).not.toHaveBeenCalled();
  });
  it("requires a trimmed suspension reason and submits only once", () => {
    render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.suspend));
    const dialog = within(screen.getByRole("dialog"));
    const confirm = dialog.getByRole("button", { name: labels.suspend });
    const reason = dialog.getByPlaceholderText(labels.suspendReasonPlaceholder);
    fireEvent.change(reason, { target: { value: " ab " } });
    expect(confirm).toBeDisabled();
    fireEvent.change(reason, { target: { value: " مراجعة " } });
    fireEvent.click(confirm);
    expect(state.suspend).toHaveBeenCalledExactlyOnceWith("مراجعة", undefined, "None", undefined);
  });
  it("submits a localized custom refund through the cancellation contract", () => {
    render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.cancel));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("radio", { name: labels.customRefund }));
    fireEvent.change(dialog.getByRole("textbox", { name: labels.customRefund }), {
      target: { value: language === "ar" ? "٢٥٫٥" : "25.5" },
    });
    fireEvent.click(dialog.getByRole("button", { name: labels.confirmCancel }));
    expect(state.cancel).toHaveBeenCalledExactlyOnceWith(undefined, undefined, "ProRata", 25.5);
  });
  it("clears cancellation state across internal mode changes", () => {
    const view = render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.cancel));
    fireEvent.change(screen.getByPlaceholderText(labels.cancelReasonPlaceholder), {
      target: { value: "draft" },
    });
    view.rerender(<TenantSubscriptionCard tenantId="a" isInternal />);
    expect(screen.queryByRole("dialog")).toBeNull();
    view.rerender(<TenantSubscriptionCard tenantId="a" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(state.cancel).not.toHaveBeenCalled();
  });
  it("keeps cancellation optional and separate from suspension", () => {
    render(<TenantSubscriptionCard tenantId="a" />);
    fireEvent.click(screen.getByText(labels.cancel));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: labels.confirmCancel }));
    expect(state.cancel).toHaveBeenCalledExactlyOnceWith(undefined, undefined, "None", undefined);
    expect(state.suspend).not.toHaveBeenCalled();
  });
});
