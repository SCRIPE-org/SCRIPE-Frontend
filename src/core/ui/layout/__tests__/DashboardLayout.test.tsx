import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardLayout } from "../dashboard-layout";
import { ScripeMainLayout } from "../scripe-main-layout";

vi.mock("@core/ui/layout/shared", async () => {
  const actual =
    await vi.importActual<typeof import("@core/ui/layout/shared")>("@core/ui/layout/shared");
  return {
    ...actual,
    AuthenticatedShellFrame: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="authenticated-shell-frame">{children}</div>
    ),
  };
});

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/overview",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    setLanguage: vi.fn(),
    t: (key: string) => key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    settings: {
      showBreadcrumbs: true,
      showNotifications: true,
      collapsibleSidebar: true,
      showFooter: true,
    },
    updateSettings: vi.fn(),
  }),
}));

vi.mock("@core/providers/tenant-branding-provider", () => ({
  useTenantBranding: () => ({
    vectorLogoUrl: "/brand/app-logo.svg",
    tenantDisplayName: "Al-Ahly SC",
  }),
}));

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    activeTenantName: "Al-Ahly SC",
    isPlatform: false,
  }),
}));

vi.mock("@core/navigation/presentation/hooks/useRailStartPageToggle", () => ({
  useRailStartPageToggle: () => ({
    state: "default",
    isCurrentStartPage: false,
    canToggle: false,
    toggle: vi.fn(),
  }),
}));

function walkTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkTsFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("DashboardLayout & Single-Shell Cutover (SCRIPE-836)", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-shell");
    window.localStorage.clear();
  });

  it("mounts ScripeMainLayout inside AuthenticatedShellFrame and stamps data-shell=adaptive even with legacy localStorage/query remnants", () => {
    window.localStorage.setItem("scr_shell_mode", "legacy-nexus");
    window.history.replaceState({}, "", "/overview?shell=legacy-nexus");

    render(
      <DashboardLayout>
        <div data-testid="workspace-child">Active Workspace Route</div>
      </DashboardLayout>,
    );

    expect(screen.getByTestId("authenticated-shell-frame")).toBeInTheDocument();
    expect(screen.getByTestId("adaptive-shell-layout")).toBeInTheDocument();
    expect(screen.getByTestId("workspace-child")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-shell", "adaptive");
  });

  it("mounts ScripeMainLayout standalone and stamps data-shell=adaptive synchronously on mount", () => {
    render(
      <ScripeMainLayout>
        <div data-testid="standalone-child">Standalone Route</div>
      </ScripeMainLayout>,
    );

    expect(screen.getByTestId("adaptive-shell-layout")).toHaveAttribute(
      "data-shell-host",
      "adaptive",
    );
    expect(screen.getByTestId("standalone-child")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-shell", "adaptive");
  });

  it("hardcodes data-shell=adaptive in index.html, server/document.ts, and server/pre-paint.ts with zero switch machinery", () => {
    const root = process.cwd();
    const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const serverDoc = fs.readFileSync(path.join(root, "server/document.ts"), "utf8");
    const prePaint = fs.readFileSync(path.join(root, "server/pre-paint.ts"), "utf8");

    expect(indexHtml).toContain('data-shell="adaptive"');
    expect(indexHtml).not.toContain("__SCRIPE_SHELL__");
    expect(indexHtml).not.toContain("data-shell-kill-switch");

    expect(serverDoc).not.toContain("shell-switch-config");
    expect(serverDoc).not.toContain("SCRIPE_SHELL_KILL_SWITCH");
    expect(serverDoc).not.toContain("__SCRIPE_SHELL__");

    expect(prePaint).toContain('root.setAttribute("data-shell", "adaptive")');
    expect(prePaint).not.toContain("legacy-nexus");
    expect(prePaint).not.toContain("shell-switch-config");
  });

  it("keeps adaptive-shell.css scoped to adaptive, keeps src/modules nexus-free, and removes Switch to Legacy Nexus", () => {
    const root = process.cwd();
    const adaptiveCss = fs.readFileSync(path.join(root, "src/shell/adaptive-shell.css"), "utf8");
    expect(adaptiveCss).toContain('html[data-shell="adaptive"]');

    const layoutDir = path.join(root, "src/core/ui/layout");
    expect(fs.existsSync(path.join(layoutDir, "shell-switch-host.tsx"))).toBe(false);
    expect(fs.existsSync(path.join(layoutDir, "shared/shell-switch-config.ts"))).toBe(false);
    expect(fs.existsSync(path.join(layoutDir, "adaptive"))).toBe(false);

    const sidebarSrc = fs.readFileSync(
      path.join(layoutDir, "scripe-main-layout/AdaptiveSidebar.tsx"),
      "utf8",
    );
    expect(sidebarSrc).not.toContain("Switch to Legacy Nexus");
    expect(sidebarSrc).not.toContain("writeClientShellPreference");

    const moduleFiles = walkTsFiles(path.join(root, "src/modules"));
    for (const file of moduleFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toContain("@core/ui/layout/nexus");
    }
  });
});
