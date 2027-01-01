import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WebhookSecretPanel } from "./WebhookSecretPanel";
import { GeneratedWebhookSecretDialog } from "./GeneratedWebhookSecretDialog";
import { RotatedWebhookSecretDialog } from "./RotatedWebhookSecretDialog";

const i18nState = vi.hoisted(() => ({ language: "en", direction: "ltr" as "ltr" | "rtl" }));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params?.expiresAt ? `${key}:${params.expiresAt}` : key,
    direction: i18nState.direction,
    language: i18nState.language,
  }),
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
  beforeEach(() => {
    i18nState.language = "en";
    i18nState.direction = "ltr";
  });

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

    expect(
      screen.queryByRole("button", { name: /reveal|show|hide|copy/i }),
    ).not.toBeInTheDocument();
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

describe("One-time webhook secret dialogs", () => {
  const writeTextMock = vi.fn();

  beforeEach(() => {
    i18nState.language = "en";
    i18nState.direction = "ltr";
    writeTextMock.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  it("masks by default, toggles Eye reveal, copies via clipboard, and resets on close/secret change", async () => {
    const onClose = vi.fn();
    const onViewWebhook = vi.fn();
    const rawSecret = "a".repeat(64);
    const nextSecret = "c".repeat(64);

    const { rerender } = render(
      <GeneratedWebhookSecretDialog
        secret={rawSecret}
        onClose={onClose}
        onViewWebhook={onViewWebhook}
      />,
    );

    const code = screen.getByLabelText("webhooks.secretDialog.plainSecretLabel");
    expect(code).not.toHaveTextContent(rawSecret);
    expect(code).toHaveTextContent("••••••••••••••••••••••••••••••••");
    expect(code).toHaveClass("select-none");

    expect(screen.getByText("webhooks.secretDialog.signingContractTitle")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Signature")).toHaveClass("whitespace-nowrap");
    expect(screen.getByText("X-Webhook-Timestamp")).toHaveClass("whitespace-nowrap");
    expect(screen.getByText("webhooks.secretDialog.contractFormatValue")).toBeInTheDocument();

    const showBtn = screen.getByRole("button", { name: "webhooks.secretDialog.showSecret" });
    expect(showBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(showBtn);

    const hideBtn = screen.getByRole("button", { name: "webhooks.secretDialog.hideSecret" });
    expect(hideBtn).toHaveAttribute("aria-pressed", "true");
    expect(code).toHaveTextContent(rawSecret);
    expect(code).toHaveClass("select-all");

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.copySecret" }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledWith(rawSecret));
    expect(
      await screen.findByRole("button", { name: "webhooks.secretDialog.copied" }),
    ).toBeInTheDocument();

    // Closing unmounts the vault and resets reveal state
    rerender(
      <GeneratedWebhookSecretDialog
        secret={null}
        onClose={onClose}
        onViewWebhook={onViewWebhook}
      />,
    );
    rerender(
      <GeneratedWebhookSecretDialog
        secret={nextSecret}
        onClose={onClose}
        onViewWebhook={onViewWebhook}
      />,
    );
    const resetCode = screen.getByLabelText("webhooks.secretDialog.plainSecretLabel");
    expect(resetCode).not.toHaveTextContent(nextSecret);
    expect(
      screen.getByRole("button", { name: "webhooks.secretDialog.showSecret" }),
    ).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.viewWebhook" }));
    expect(onViewWebhook).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows inline fallback notice when clipboard copy is blocked", async () => {
    writeTextMock.mockRejectedValueOnce(new Error("Clipboard blocked"));
    render(<GeneratedWebhookSecretDialog secret={"d".repeat(64)} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.copySecret" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("webhooks.secretDialog.copyFailed");
  });

  it("masks by default and localizes grace window date in EN and AR on RotatedWebhookSecretDialog", async () => {
    const onClose = vi.fn();
    const rawSecret = "b".repeat(64);

    const { rerender } = render(
      <RotatedWebhookSecretDialog
        secret={rawSecret}
        previousSecretExpiresAt="2026-12-31T23:00:00Z"
        onClose={onClose}
      />,
    );

    const code = screen.getByLabelText("webhooks.secretDialog.plainSecretLabel");
    expect(code).not.toHaveTextContent(rawSecret);
    expect(screen.getByText(/webhooks\.secretDialog\.graceWindowNote:.*2026/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.copySecret" }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledWith(rawSecret));

    // Arabic locale uses ar-EG-u-nu-latn (Western digits, localized month)
    i18nState.language = "ar";
    i18nState.direction = "rtl";
    rerender(
      <RotatedWebhookSecretDialog
        secret={rawSecret}
        previousSecretExpiresAt="2026-12-31T23:00:00Z"
        onClose={onClose}
      />,
    );
    const arNote = screen.getByText(/webhooks\.secretDialog\.graceWindowNote:/);
    expect(arNote.textContent).toContain("2026");
    expect(arNote.textContent).toContain("31");
    expect(arNote.textContent).not.toContain("Dec 31, 2026 at");

    fireEvent.click(screen.getByRole("button", { name: "webhooks.secretDialog.done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
