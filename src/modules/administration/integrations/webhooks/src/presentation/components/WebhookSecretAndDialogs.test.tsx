import { describe, expect, it, vi } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WebhookSecretPanel } from "./WebhookSecretPanel";
import { GeneratedWebhookSecretDialog } from "./GeneratedWebhookSecretDialog";
import { RotatedWebhookSecretDialog } from "./RotatedWebhookSecretDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr", language: "en" }),
}));

vi.mock("@core/routing/docs", () => ({
  portalLink: (path: string) => new URL(`https://docs.example.test${path}`),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("WebhookSecretPanel (GET read custody)", () => {
  it("renders a static non-exposed sentinel with zero reveal or copy controls", () => {
    render(
      <WebhookSecretPanel
        hasPreviousSecret={false}
        previousSecretExpiresAt={null}
        onRotate={vi.fn()}
        isRotating={false}
        canRotate
      />,
    );

    const sentinel = screen.getByLabelText("webhooks.secret");
    expect(sentinel).toHaveTextContent("••••••••••••••••");
    expect(sentinel).toHaveClass("select-none");
    expect(screen.getByText("webhooks.secretNotExposed")).toBeInTheDocument();
    expect(screen.getByText("webhooks.dualSignatureNote")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Signature")).toBeInTheDocument();

    expect(screen.queryByRole("button", { name: /reveal|hide|copy/i })).not.toBeInTheDocument();
  });

  it("shows the 24-hour grace banner when a previous secret is active", () => {
    render(
      <WebhookSecretPanel
        hasPreviousSecret
        previousSecretExpiresAt="2026-12-31T23:00:00Z"
        onRotate={vi.fn()}
        isRotating={false}
        canRotate={false}
      />,
    );

    expect(screen.getByText("webhooks.gracePeriod")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "webhooks.rotateSecret" })).not.toBeInTheDocument();
  });

  it("invokes onRotate only after confirming the rotation dialog", () => {
    const onRotate = vi.fn();
    render(
      <WebhookSecretPanel
        hasPreviousSecret={false}
        previousSecretExpiresAt={null}
        onRotate={onRotate}
        isRotating={false}
        canRotate
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "webhooks.rotateSecret" }));
    expect(onRotate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.rotateSecretConfirm" }));
    expect(onRotate).toHaveBeenCalledTimes(1);
  });
});

describe("One-time webhook secret reveal dialogs", () => {
  it("blocks copying and text selection on GeneratedWebhookSecretDialog", () => {
    const onClose = vi.fn();
    const onViewWebhook = vi.fn();
    const rawSecret = "a".repeat(64);

    render(
      <GeneratedWebhookSecretDialog
        secret={rawSecret}
        onClose={onClose}
        onViewWebhook={onViewWebhook}
      />,
    );

    const code = screen.getByLabelText("webhooks.secretDialog.plainSecretLabel");
    expect(code).toHaveTextContent(rawSecret);
    expect(code).toHaveClass("select-none");

    const copyEvent = createEvent.copy(code);
    fireEvent(code, copyEvent);
    expect(copyEvent.defaultPrevented).toBe(true);

    expect(screen.queryByRole("button", { name: /copy/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.viewWebhook" }));
    expect(onViewWebhook).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("blocks copying and shows grace window notice on RotatedWebhookSecretDialog", () => {
    const onClose = vi.fn();
    const rawSecret = "b".repeat(64);

    render(
      <RotatedWebhookSecretDialog
        secret={rawSecret}
        previousSecretExpiresAt="2026-12-31T23:00:00Z"
        onClose={onClose}
      />,
    );

    const code = screen.getByLabelText("webhooks.secretDialog.plainSecretLabel");
    expect(code).toHaveTextContent(rawSecret);
    expect(code).toHaveClass("select-none");

    const copyEvent = createEvent.copy(code);
    fireEvent(code, copyEvent);
    expect(copyEvent.defaultPrevented).toBe(true);

    expect(screen.getByText("webhooks.secretDialog.graceWindowNote")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /copy/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
