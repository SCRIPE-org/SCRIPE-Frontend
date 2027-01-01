import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const { mockToastError, writeTextMock } = vi.hoisted(() => ({
  mockToastError: vi.fn(),
  writeTextMock: vi.fn(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr", language: "en" }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: mockToastError }),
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

import {
  WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET,
  WEBHOOK_VERIFICATION_TABS,
  buildWebhookVerificationSnippet,
  type WebhookVerificationContext,
} from "../webhookVerificationSnippets";
import { buildWebhookVerificationAiPrompt } from "../webhookVerificationPrompts";
import { WebhookVerificationKit } from "./WebhookVerificationKit";

const SAMPLE_CANARY = "whsec_live_SUPER_SECRET_CANARY_9876543210";

const BASE_CONTEXT: WebhookVerificationContext = {
  environment: "Production",
  endpointUrl: "https://hooks.example.org/secret-path?token=leaked-query",
  events: ["booking.created", "invoice.paid"],
  subscribeAllEvents: false,
  isEventsRestricted: false,
  isUrlRestricted: false,
};

describe("webhookVerificationSnippets & prompts (OWASP + dual-sig contract)", () => {
  it("enforces all 5 security invariants across all 9 language snippets and strips URL paths/queries", () => {
    const langTabs = WEBHOOK_VERIFICATION_TABS.filter((t) => t !== "prompt");
    expect(WEBHOOK_VERIFICATION_TABS).toEqual([
      "node",
      "csharp",
      "python",
      "go",
      "rust",
      "java",
      "php",
      "ruby",
      "curl",
      "prompt",
    ]);

    const constantTimeCheck: Record<(typeof langTabs)[number], RegExp> = {
      node: /timingSafeEqual/,
      csharp: /FixedTimeEquals/,
      python: /compare_digest/,
      go: /hmac\.Equal/,
      rust: /ct_eq/,
      java: /MessageDigest\.isEqual/,
      php: /hash_equals/,
      ruby: /fixed_length_secure_compare/,
      curl: /constant time/i,
    };

    for (const tab of langTabs) {
      const code = buildWebhookVerificationSnippet(tab, BASE_CONTEXT);
      expect(code).toContain("X-Webhook-Signature");
      expect(code).toContain("X-Webhook-Timestamp");
      expect(code).not.toMatch(/X-SCRIPE-Signature/i);
      expect(code).toContain("SCRIPE_WEBHOOK_SECRET");
      expect(code).toContain(WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET);
      expect(code).toContain("300");
      expect(code).toMatch(constantTimeCheck[tab]);
      expect(code).toMatch(/comma-separated/i);
      expect(code).not.toContain("secret-path");
      expect(code).not.toContain("leaked-query");
      expect(code).not.toContain(SAMPLE_CANARY);
    }

    const pythonCode = buildWebhookVerificationSnippet("python", BASE_CONTEXT);
    expect(pythonCode).toContain("timestamp_header.isascii() and timestamp_header.isdigit()");
    expect(pythonCode).toContain(
      'hmac.compare_digest(part.strip().lower().encode("utf-8"), expected)',
    );

    const csharpCode = buildWebhookVerificationSnippet("csharp", BASE_CONTEXT);
    expect(csharpCode).toContain("NumberStyles.None");
    expect(csharpCode).toContain("ReadAsync(chunk)");
    expect(csharpCode).not.toContain("CopyToAsync");

    const rustCode = buildWebhookVerificationSnippet("rust", BASE_CONTEXT);
    expect(rustCode).toContain("is_ascii_digit");
    expect(rustCode).toContain("abs_diff");
    expect(rustCode).toContain("raw_body.len() > MAX_PAYLOAD_BYTES");

    const javaCode = buildWebhookVerificationSnippet("java", BASE_CONTEXT);
    expect(javaCode).toContain("@RequestBody byte[] rawBody");
    expect(javaCode).toContain("HexFormat.of().formatHex");
    expect(javaCode).toContain("NumberFormatException");

    const phpCode = buildWebhookVerificationSnippet("php", BASE_CONTEXT);
    expect(phpCode).toContain("preg_match('/\\A[0-9]+\\z/'");
    expect(phpCode).toContain("FILTER_VALIDATE_INT");
    expect(phpCode).toContain(
      "file_get_contents('php://input', false, null, 0, MAX_PAYLOAD_BYTES + 1)",
    );

    const rubyCode = buildWebhookVerificationSnippet("ruby", BASE_CONTEXT);
    expect(rubyCode).toContain("/\\A[0-9]+\\z/.match?");
    expect(rubyCode).toContain("request.body.read(MAX_PAYLOAD_BYTES + 1)");
    expect(rubyCode).toContain("candidate.bytesize == expected.bytesize");
  });

  it("generates zero-secret English AI prompts for all 10 tabs and honors FLS event/URL restrictions", () => {
    for (const tab of WEBHOOK_VERIFICATION_TABS) {
      const prompt = buildWebhookVerificationAiPrompt(tab, BASE_CONTEXT);
      expect(prompt).toContain("X-Webhook-Signature");
      expect(prompt).toContain("X-Webhook-Timestamp");
      expect(prompt).toContain("REPLACE_WITH_YOUR_SCRIPE_WEBHOOK_SECRET");
      expect(prompt).toContain("NEVER ask me to paste my live webhook signing secret into chat");
      expect(prompt).toContain("raw unparsed");
      expect(prompt).toContain("300 seconds");
      expect(prompt).toContain("booking.created");
      expect(prompt).toContain("Target endpoint origin: https://hooks.example.org");
      expect(prompt).not.toContain("https://hooks.example.org/webhook");
      expect(prompt).not.toContain("secret-path");
      expect(prompt).not.toContain("leaked-query");
      expect(prompt).not.toContain(SAMPLE_CANARY);

      const restrictedPrompt = buildWebhookVerificationAiPrompt(tab, {
        ...BASE_CONTEXT,
        isEventsRestricted: true,
        isUrlRestricted: true,
      });
      expect(restrictedPrompt).not.toContain("booking.created");
      expect(restrictedPrompt).not.toContain("invoice.paid");
      expect(restrictedPrompt).not.toContain("hooks.example.org");
    }

    const autoDetect = buildWebhookVerificationAiPrompt("prompt", BASE_CONTEXT);
    expect(autoDetect).toContain("package.json");
    expect(autoDetect).toContain("*.csproj");
    expect(autoDetect).toContain("pyproject.toml");
    expect(autoDetect).toContain("go.mod");
    expect(autoDetect).toContain("Cargo.toml");
    expect(autoDetect).toContain("pom.xml");
    expect(autoDetect).toContain("build.gradle");
    expect(autoDetect).toContain("composer.json");
    expect(autoDetect).toContain("Gemfile");
    expect(autoDetect).toContain("Tampered raw body");
    expect(autoDetect).toContain("previous (2nd) signature");

    const restrictedSubscribeAll = buildWebhookVerificationAiPrompt("node", {
      ...BASE_CONTEXT,
      events: [],
      subscribeAllEvents: false,
    });
    expect(restrictedSubscribeAll).not.toContain("All authorized tenant events");
  });
});

describe("WebhookVerificationKit component", () => {
  beforeEach(() => {
    mockToastError.mockReset();
    writeTextMock.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  it("renders all 10 wrapping tabs, supports dual Copy snippet + Copy AI prompt actions, and uses single CTA on Other tab", async () => {
    const { container } = render(<WebhookVerificationKit context={BASE_CONTEXT} />);

    expect(container.textContent).not.toMatch(/X-SCRIPE-Signature/i);
    expect(screen.getAllByRole("tab")).toHaveLength(10);
    expect(screen.getByRole("tablist")).toHaveClass("flex-wrap");

    const preview = container.querySelector("pre");
    expect(preview).toHaveAttribute("dir", "ltr");

    fireEvent.click(
      screen.getByRole("button", { name: "webhooks.flagship.verifyKit.copySnippet" }),
    );
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(1));
    expect(writeTextMock.mock.calls[0]![0]).toContain("crypto.timingSafeEqual");
    expect(
      await screen.findByRole("button", { name: "webhooks.flagship.verifyKit.snippetCopied" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "webhooks.flagship.verifyKit.copyAiPrompt" }),
    );
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(2));
    expect(writeTextMock.mock.calls[1]![0]).toContain("Implement production-grade SCRIPE CONNECT");
    expect(
      await screen.findByRole("button", { name: "webhooks.flagship.verifyKit.promptCopied" }),
    ).toBeInTheDocument();

    // Switch to Other (AI Prompt) tab via mouseDown/click (Radix Tabs trigger)
    const promptTab = screen.getByRole("tab", {
      name: "webhooks.flagship.verifyKit.tabs.prompt",
    });
    fireEvent.mouseDown(promptTab, { button: 0 });
    fireEvent.click(promptTab);

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /copySnippet|snippetCopied/ }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "webhooks.flagship.verifyKit.copyAiPrompt" }),
    ).toBeInTheDocument();
  });

  it("shows honest error toast when clipboard write is denied", async () => {
    writeTextMock.mockRejectedValueOnce(new Error("Clipboard denied"));
    render(<WebhookVerificationKit context={BASE_CONTEXT} />);

    fireEvent.click(
      screen.getByRole("button", { name: "webhooks.flagship.verifyKit.copySnippet" }),
    );
    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith({
        title: "common.error",
        description: "webhooks.flagship.verifyKit.copyFailed",
      }),
    );
  });
});
