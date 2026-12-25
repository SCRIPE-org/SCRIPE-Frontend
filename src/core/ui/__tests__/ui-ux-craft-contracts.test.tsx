import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { Alert, AlertDescription, AlertTitle } from "../alert";
import { CreatableCombobox } from "../creatable-combobox";
import { GenericModal } from "@core/crud/components/generic-modal";
import { resolveIntlLocale } from "@core/common/utils";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";
import { UnactivatedAccountAlert } from "@modules/auth/signin/src/presentation/components/UnactivatedAccountAlert";

if (typeof (globalThis as Record<string, unknown>).ResizeObserver === "undefined") {
  (globalThis as Record<string, unknown>).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      (params?.defaultValue as string | undefined) ?? key,
    direction: "ltr" as const,
    language: "en" as const,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

describe("UI/UX craft, heading hierarchy, locale, and primitive contracts", () => {
  it("renders AlertTitle as <div> by default and supports explicit heading levels via as", () => {
    const { container, rerender } = render(
      <Alert>
        <AlertTitle>Notice</AlertTitle>
        <AlertDescription>Details</AlertDescription>
      </Alert>,
    );

    const defaultTitle = screen.getByText("Notice");
    expect(defaultTitle.tagName).toBe("DIV");
    expect(container.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(0);

    rerender(
      <Alert>
        <AlertTitle as="h2">Section notice</AlertTitle>
        <AlertDescription>Details</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Section notice" })).toBeInTheDocument();
  });

  it("renders UnactivatedAccountAlert title without skipping heading levels", () => {
    const { container } = render(
      <UnactivatedAccountAlert
        t={(key) => key}
        isLoading={false}
        onResendSetupEmail={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(container.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(0);
    expect(screen.getByText("auth.accountSetup.activationRequiredTitle").tagName).toBe("P");
  });

  it("resolves Arabic locale to Gregorian calendar with Latin digits via resolveIntlLocale", () => {
    expect(resolveIntlLocale("ar")).toBe("ar-EG-u-nu-latn");
    expect(resolveIntlLocale("en")).toBe("en-US");

    const formatted = new Intl.DateTimeFormat(resolveIntlLocale("ar"), {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date("2026-12-25T00:00:00Z"));
    expect(formatted).toMatch(/2026/);
    expect(formatted).not.toMatch(/[\u0660-\u0669]/);
  });

  it("defines the three core crud locale keys in both EN and AR dictionaries", () => {
    const enCrud = (en as unknown as Record<string, Record<string, Record<string, unknown>>>).crud;
    const arCrud = (ar as unknown as Record<string, Record<string, Record<string, unknown>>>).crud;

    expect(typeof enCrud?.kanban?.collapsedStageRail).toBe("string");
    expect(typeof arCrud?.kanban?.collapsedStageRail).toBe("string");
    expect(String(enCrud?.kanban?.collapsedStageRail).trim().length).toBeGreaterThan(0);
    expect(String(arCrud?.kanban?.collapsedStageRail).trim().length).toBeGreaterThan(0);

    expect(typeof enCrud?.split?.selectionMissing).toBe("string");
    expect(typeof arCrud?.split?.selectionMissing).toBe("string");
    expect(typeof enCrud?.split?.selectFirst).toBe("string");
    expect(typeof arCrud?.split?.selectFirst).toBe("string");
  });

  it("keeps GenericModal body padding symmetrical without a redundant trailing pe-4", () => {
    render(
      <GenericModal open onOpenChange={vi.fn()} title="Edit item">
        <div data-testid="modal-body-child">Body</div>
      </GenericModal>,
    );

    const bodyChild = screen.getByTestId("modal-body-child");
    const paddedBody = bodyChild.parentElement;
    expect(paddedBody).not.toBeNull();
    expect(paddedBody?.className).toContain("px-[calc(var(--spacing-unit)*1.5)]");
    expect(paddedBody?.className).not.toContain("pe-4");
  });

  it("renders CreatableCombobox trigger at h-10 with a hit-area-safe clear button", () => {
    render(
      <CreatableCombobox options={["Maadi", "Zamalek"]} value="Maadi" onChange={vi.fn()} />,
    );

    const combobox = screen.getByRole("combobox");
    expect(combobox.className).toContain("h-10");
    expect(combobox.className).toContain("min-h-10");

    const clearBtn = screen.getByRole("button", { name: "Clear selection" });
    expect(clearBtn.className).toContain("h-8");
    expect(clearBtn.className).toContain("w-8");
  });

  it("guards Arabic glyphs against synthetic italics in globals.css and raises profile SVG labels to 11", () => {
    const css = readFileSync(resolve(process.cwd(), "src/shell/globals.css"), "utf8");
    expect(css).toMatch(/:is\(html\[lang="ar"\],\s*\[lang="ar"\],\s*:lang\(ar\)\)\s*\.italic\s*\{\s*font-style:\s*normal;\s*\}/);

    const svgOverlay = readFileSync(
      resolve(
        process.cwd(),
        "src/modules/shared/profile/core/src/presentation/components/SessionRadarSvgOverlay.tsx",
      ),
      "utf8",
    );
    expect(svgOverlay).toContain('fontSize="11"');
    expect(svgOverlay).not.toContain('fontSize="9.5"');
    expect(svgOverlay).toContain("absolute top-3 end-3 z-20");
  });
});
