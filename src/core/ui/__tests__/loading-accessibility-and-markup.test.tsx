import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AuthLoading from "../../../app/(auth)/loading";
import { LoadingSpinner } from "../loading-spinner";

let mockLoadingStyle: "spinner" | "dots" | "pulse" = "spinner";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      (params?.defaultValue as string) ?? (key === "common.loading" ? "Loading..." : key),
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    loadingStyle: mockLoadingStyle,
  }),
}));

describe("Loading accessibility & inline HTML5 phrasing validity", () => {
  beforeEach(() => {
    mockLoadingStyle = "spinner";
  });

  afterEach(() => {
    cleanup();
  });

  it("exposes an accessible live status region on (auth)/loading.tsx instead of hiding it with aria-hidden", () => {
    const { container } = render(<AuthLoading />);

    const status = screen.getByRole("status", { name: "Loading..." });
    expect(status).toBeInTheDocument();
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).not.toHaveAttribute("aria-hidden", "true");

    const srOnly = container.querySelector(".sr-only");
    expect(srOnly).toHaveTextContent("Loading...");

    const decorativeDots = container.querySelector('[aria-hidden="true"]');
    expect(decorativeDots).not.toBeNull();
    expect(decorativeDots?.tagName).toBe("SPAN");
    expect(status.querySelector("div")).toBeNull();
  });

  it.each(["spinner", "dots", "pulse"] as const)(
    "renders LoadingSpinner inline mode (%s) as <span> with zero <div> elements for valid <button>/<p> nesting",
    (style) => {
      mockLoadingStyle = style;

      const { container } = render(
        <div>
          <button type="button">
            <LoadingSpinner size="inline" />
            <span>Save</span>
          </button>
          <p>
            <LoadingSpinner size="inline" />
            Saving changes...
          </p>
        </div>,
      );

      const button = container.querySelector("button");
      const paragraph = container.querySelector("p");

      expect(button?.querySelector("div")).toBeNull();
      expect(paragraph?.querySelector("div")).toBeNull();

      const inlineRoots = container.querySelectorAll(
        "button > span.inline-flex, p > span.inline-flex",
      );
      expect(inlineRoots).toHaveLength(2);
      for (const el of inlineRoots) {
        expect(el.tagName).toBe("SPAN");
      }
    },
  );

  it("keeps block LoadingSpinner accessible with role='status' and aria-busy='true'", () => {
    render(<LoadingSpinner size="md" />);
    const status = screen.getByRole("status", { name: "Loading..." });
    expect(status).toHaveAttribute("aria-busy", "true");
  });
});
