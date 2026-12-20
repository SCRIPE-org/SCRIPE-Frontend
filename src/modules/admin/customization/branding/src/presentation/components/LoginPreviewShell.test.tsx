import { render, fireEvent, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { LoginPreviewShell } from "./LoginPreviewShell";
const preview = vi.hoisted(() => ({ layout: "centered", page: "forgot-password" }));
vi.mock("@core/routing/navigation", () => ({
  useSearchParams: () => new URLSearchParams({ page: preview.page }),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ direction: "ltr", t: (key: string) => key }),
}));
vi.mock("@core/providers/theme-provider", () => ({ useTheme: () => ({ setTheme: vi.fn() }) }));
vi.mock("@core/ui/layout/common/language-switcher", () => ({ LanguageSwitcher: () => null }));
vi.mock("@core/ui/layout/common/theme-switcher", () => ({ ThemeSwitcher: () => null }));
vi.mock("@core/components/auth-surfaces", () => ({
  useCoreLoginBrandingTokens: () => ({
    layout: preview.layout,
    config: {},
    slotConfig: {},
    a11y: { readingGuide: true, readingMask: true },
  }),
  CoreLoginBranding: () => null,
  CoreSlotRenderer: () => null,
}));
vi.mock("./builder/CanvasRenderer", () => ({ CanvasRenderer: () => <div data-testid="canvas" /> }));
vi.mock("@core/common/postmessage-security", () => ({
  isTrustedSameOriginParentMessage: (e: MessageEvent) => e.source === window.parent,
  parseStudioThemeMessage: () => null,
  parseStudioDraftUpdateMessage: (data: { loginBrandingJson?: string }) =>
    data.loginBrandingJson ? data : null,
  postToPreviewParent: () => false,
  postToSameOriginParent: () => false,
}));
afterEach(cleanup);
const layouts = [
  "split-left",
  "centered",
  "branded-full",
  "minimal",
  "overlay",
  "magazine",
  "stacked",
  "sidebar-compact",
  "asymmetric",
  "floating",
  "immersive",
  "split-diagonal",
  "carousel",
  "glass-morphism",
  "gradient-wave",
  "spotlight",
  "dual-panel",
  "corner-card",
  "vertical-split",
  "fullscreen-form",
  "mosaic",
  "vault",
  "split-right",
] as const;
describe("studio login preview", () => {
  it.each(layouts)(
    "shows only one reading guide, mask and sanitized page background in %s",
    (layout) => {
      preview.layout = layout;
      const { container } = render(<LoginPreviewShell />);
      const send = (bgColor: string) =>
        fireEvent(
          window,
          new MessageEvent("message", {
            source: window.parent,
            data: {
              loginBrandingJson: JSON.stringify({
                pages: {
                  "forgot-password": { inheritBackground: false, bgType: "solid", bgColor },
                },
              }),
            },
          }),
        );
      send("#123abc");
      expect(container.querySelectorAll(".login-a11y-reading-guide")).toHaveLength(1);
      expect(container.querySelectorAll(".login-a11y-reading-mask-top")).toHaveLength(1);
      expect(container.querySelectorAll(".login-a11y-reading-mask-bottom")).toHaveLength(1);
      fireEvent.mouseMove(document, { clientY: 100 });
      expect(container.querySelector<HTMLElement>(".login-a11y-reading-guide")?.style.top).toBe(
        "94px",
      );
      expect(container.querySelector("style")?.textContent).toContain("#123abc");
      expect(fireEvent.submit(container.querySelector("form")!)).toBe(false);
      send("invalid-color");
      expect(container.querySelector("style")?.textContent ?? "").not.toContain("invalid-color");
    },
  );
});

it("keeps the global builder exclusive to login and supports independent page canvases", () => {
  const { container, queryByTestId } = render(<LoginPreviewShell />);
  const send = (activeAuthPage: string, overrides = {}) =>
    fireEvent(
      window,
      new MessageEvent("message", {
        source: window.parent,
        data: {
          activeAuthPage,
          loginBrandingJson: JSON.stringify({
            canvasMode: "builder",
            components: [{ id: "one" }],
            pages: { [activeAuthPage]: overrides },
          }),
        },
      }),
    );
  send("login");
  expect(queryByTestId("canvas")).not.toBeNull();
  expect(container.querySelectorAll(".login-a11y-reading-guide")).toHaveLength(1);
  for (const id of ["forgot-password", "reset-password"]) {
    send(id);
    expect(queryByTestId("canvas")).toBeNull();
    expect(fireEvent.submit(container.querySelector("form")!)).toBe(false);
    send(id, { canvasMode: "builder", canvasComponents: [{ id: "dedicated" }] });
    expect(queryByTestId("canvas")).not.toBeNull();
  }
});

it("uses the platform SVG until a valid tenant logo is supplied", () => {
  preview.layout = "split-left";
  const { container } = render(<LoginPreviewShell />);
  const logo = () => container.querySelector(".login-logo img")?.getAttribute("src");
  expect(logo()).toBe("/brand/app-logo.svg");
  expect(container.querySelector(".login-logo img")).toHaveClass("object-contain");
  const send = (logoUrl: string) =>
    fireEvent(
      window,
      new MessageEvent("message", {
        source: window.parent,
        data: { loginBrandingJson: JSON.stringify({ logoUrl }) },
      }),
    );
  send("/brand/tenant-logo.png");
  expect(logo()).toBe("/brand/tenant-logo.png");
  send("//other.invalid/tenant.png");
  expect(logo()).toBe("/brand/app-logo.svg");
});
