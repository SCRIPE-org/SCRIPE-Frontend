import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WebhookEventType, WebhookTestResult } from "../../domain/entities/Webhook";
import { WebhookService } from "../../data/services/WebhookService";
import { WebhookEventExplorerPanel } from "./WebhookEventExplorerPanel";

const { writeTextMock } = vi.hoisted(() => ({ writeTextMock: vi.fn() }));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
    direction: "ltr",
    language: "en",
  }),
}));

const EVENTS: WebhookEventType[] = [
  new WebhookEventType(
    "booking.created",
    "bookings",
    "Booking created",
    '{"event":"booking.created","id":"bk_1"}',
  ),
  new WebhookEventType(
    "invoice.paid",
    "billing",
    "Invoice paid",
    '{"event":"invoice.paid","amount":120}',
  ),
];

const BASE_PROPS = {
  events: EVENTS,
  isLoading: false,
  subscribedEvents: ["booking.created"],
  subscribeAllEvents: false,
  isEventsRestricted: false,
  isSubscribeAllRestricted: false,
  canTest: true,
  isWebhookActive: true,
  isTesting: false,
  testingEventType: null,
  testResult: null,
  lastTestedEventType: null,
  onSendSample: vi.fn(),
};

describe("WebhookEventExplorerPanel", () => {
  beforeEach(() => {
    BASE_PROPS.onSendSample = vi.fn();
    writeTextMock.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  it("filters All/Subscribed + search, copies pretty JSON, and sends selected sample event", async () => {
    const { container, rerender } = render(<WebhookEventExplorerPanel {...BASE_PROPS} />);

    expect(screen.getByText("webhooks.flagship.explorer.subscribedBadge")).toBeInTheDocument();
    const preview = container.querySelector("pre");
    expect(preview).toHaveAttribute("dir", "ltr");
    expect(preview?.textContent).toContain('"event": "booking.created"');

    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.explorer.copyJson" }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(1));
    expect(writeTextMock.mock.calls[0]![0]).toContain('"bk_1"');
    expect(
      await screen.findByRole("button", { name: "webhooks.flagship.explorer.jsonCopied" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /webhooks\.flagship\.explorer\.filterSubscribed/ }),
    );
    expect(screen.queryByRole("button", { name: /invoice\.paid/ })).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /webhooks\.flagship\.explorer\.filterAll/ }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "webhooks.form.searchEvents" }), {
      target: { value: "invoice" },
    });
    expect(screen.queryByRole("button", { name: /booking\.created/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.explorer.sendSample" }));
    expect(BASE_PROPS.onSendSample).toHaveBeenCalledWith("invoice.paid");

    rerender(
      <WebhookEventExplorerPanel
        {...BASE_PROPS}
        testResult={new WebhookTestResult(true, 200, 142.4, '{"ok":true}', null)}
        lastTestedEventType="invoice.paid"
      />,
    );
    expect(screen.getByText(/webhooks\.testResultMeta:.*200.*142/)).toBeInTheDocument();
  });

  it("shows clipboard fallback alert when copy is denied and disables sample send when inactive", async () => {
    writeTextMock.mockRejectedValueOnce(new Error("Denied"));
    const { rerender } = render(
      <WebhookEventExplorerPanel {...BASE_PROPS} isWebhookActive={false} />,
    );

    expect(
      screen.getByRole("button", { name: "webhooks.flagship.explorer.sendSample" }),
    ).toBeDisabled();
    expect(screen.getByText("webhooks.flagship.explorer.inactiveHint")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.explorer.copyJson" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "webhooks.flagship.verifyKit.copyFailed",
    );

    rerender(<WebhookEventExplorerPanel {...BASE_PROPS} canTest={false} />);
    expect(
      screen.queryByRole("button", { name: "webhooks.flagship.explorer.sendSample" }),
    ).not.toBeInTheDocument();
  });

  it("fails closed on FLS-restricted events or subscribeAllEvents (hides Subscribed filter and badges)", () => {
    const { rerender } = render(
      <WebhookEventExplorerPanel {...BASE_PROPS} isEventsRestricted subscribeAllEvents />,
    );
    expect(screen.queryByRole("button", { name: /filterSubscribed/ })).not.toBeInTheDocument();
    expect(
      screen.queryByText("webhooks.flagship.explorer.subscribedBadge"),
    ).not.toBeInTheDocument();

    rerender(<WebhookEventExplorerPanel {...BASE_PROPS} isSubscribeAllRestricted />);
    expect(screen.queryByRole("button", { name: /filterSubscribed/ })).not.toBeInTheDocument();
    expect(
      screen.queryByText("webhooks.flagship.explorer.subscribedBadge"),
    ).not.toBeInTheDocument();
  });
});

describe("WebhookService.test backward compatibility", () => {
  it("sends empty body for default ping and { eventType } for sample event tests", async () => {
    const post = vi.fn().mockResolvedValue({
      isSuccess: true,
      statusCode: 200,
      latencyMs: 50,
    });
    const service = new WebhookService({ post } as never);

    await service.test("wh-1");
    expect(post).toHaveBeenLastCalledWith(expect.stringContaining("/wh-1/test"), {});

    await service.test("wh-1", " booking.created ");
    expect(post).toHaveBeenLastCalledWith(expect.stringContaining("/wh-1/test"), {
      eventType: "booking.created",
    });
  });
});
