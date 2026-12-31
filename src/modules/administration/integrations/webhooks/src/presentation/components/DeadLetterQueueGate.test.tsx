import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WebhookDeliveryLog } from "../../domain/entities/Webhook";
import { DeadLetterQueue } from "./DeadLetterQueue";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr" }),
}));

function buildDeadLetter(overrides?: Partial<ConstructorParameters<typeof WebhookDeliveryLog>[0]>) {
  return new WebhookDeliveryLog({
    id: "dlq-1",
    eventDeliveryId: "evt-del-001",
    eventType: "user.created",
    payloadJson: '{"userId":"u1"}',
    requestUrl: "https://hooks.example.org/events",
    requestHeaders: '{"X-Webhook-Signature":"sha256=abc"}',
    httpStatusCode: 500,
    responseBody: "Internal Error",
    errorMessage: "HTTP 500",
    status: "DeadLettered",
    nextRetryAt: null,
    maxAttempts: 5,
    attemptNumber: 5,
    latencyMs: 240,
    isSuccess: false,
    createdAt: "2026-12-30T10:00:00Z",
    ...overrides,
  });
}

describe("DeadLetterQueue inactive replay gate (W5 409 parity)", () => {
  it("warns, disables replay actions, and offers inline activation when endpoint is inactive", () => {
    const onActivate = vi.fn();
    const onReplay = vi.fn();
    const onReplayAll = vi.fn();

    render(
      <DeadLetterQueue
        logs={[buildDeadLetter()]}
        page={1}
        pageSize={10}
        totalCount={1}
        onPageChange={vi.fn()}
        onReplay={onReplay}
        onReplayAll={onReplayAll}
        isReplaying={false}
        isReplayingAll={false}
        isLoading={false}
        canReplay
        isWebhookActive={false}
        onActivate={onActivate}
      />,
    );

    const warning = screen.getByRole("alert");
    expect(warning).toHaveTextContent("webhooks.deadLetters.inactiveWarningTitle");
    expect(warning).toHaveTextContent("webhooks.deadLetters.inactiveWarning");

    const replayAll = screen.getByRole("button", { name: "webhooks.deadLetters.replayAll" });
    const replayRow = screen.getByRole("button", { name: "webhooks.deadLetters.replay" });
    expect(replayAll).toBeDisabled();
    expect(replayRow).toBeDisabled();
    expect(replayAll).toHaveAttribute("aria-describedby", warning.id);
    expect(replayRow).toHaveAttribute("aria-describedby", warning.id);

    fireEvent.click(screen.getByRole("button", { name: "webhooks.deadLetters.activateToReplay" }));
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onReplay).not.toHaveBeenCalled();
    expect(onReplayAll).not.toHaveBeenCalled();
  });

  it("enables replay and expands payload details via semantic toggle button when active", () => {
    const onReplay = vi.fn();

    render(
      <DeadLetterQueue
        logs={[buildDeadLetter()]}
        page={1}
        pageSize={10}
        totalCount={1}
        onPageChange={vi.fn()}
        onReplay={onReplay}
        onReplayAll={vi.fn()}
        isReplaying={false}
        isReplayingAll={false}
        isLoading={false}
        canReplay
        isWebhookActive
      />,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const replayRow = screen.getByRole("button", { name: "webhooks.deadLetters.replay" });
    expect(replayRow).toBeEnabled();
    fireEvent.click(replayRow);
    expect(onReplay).toHaveBeenCalledWith("dlq-1");

    const expandButton = screen.getByRole("button", {
      name: /user\.created \(500\)/i,
    });
    expect(expandButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expandButton);
    expect(expandButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("evt-del-001")).toBeInTheDocument();
  });

  it("hides replay and activation actions when caller lacks webhooks.update", () => {
    render(
      <DeadLetterQueue
        logs={[buildDeadLetter()]}
        page={1}
        pageSize={10}
        totalCount={1}
        onPageChange={vi.fn()}
        onReplay={vi.fn()}
        onReplayAll={vi.fn()}
        isReplaying={false}
        isReplayingAll={false}
        isLoading={false}
        canReplay={false}
        isWebhookActive={false}
        onActivate={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "webhooks.deadLetters.replay" })).toBeNull();
    expect(screen.queryByRole("button", { name: "webhooks.deadLetters.replayAll" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "webhooks.deadLetters.activateToReplay" }),
    ).toBeNull();
  });
});
