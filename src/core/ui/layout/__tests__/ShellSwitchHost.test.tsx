import fs from "node:fs";
import path from "node:path";
import React, { useEffect, useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applySettingsToDOM } from "@core/settings/dom-applicator";
import { defaultSettings } from "@core/settings/defaults";
import { registerUserSubscriptionFetcher } from "@core/hooks/user-feature-bridge";
import {
  DEFAULT_SHELL_KIND,
  SHELL_ADAPTIVE_FEATURE_KEY,
  SHELL_MODE_COOKIE_NAME,
  SHELL_MODE_STORAGE_KEY,
  clearClientShellPreference,
  isShellKillSwitchEnvEnabled,
  readClientShellPreference,
  resolveRuntimeShell,
  writeClientShellPreference,
} from "@core/ui/layout/shared/shell-switch-config";
import { ShellSwitchHost } from "../shell-switch-host";

vi.mock("@core/ui/layout/nexus/nexus-layout", () => ({
  NexusLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="nexus-layout-shell">
      <main id="nexus-content">{children}</main>
    </div>
  ),
}));

function collectTsFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(fullPath, acc);
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

describe("ShellSwitchHost — SCRIPE-822 Protected Nexus Isolation & 4-Tier Runtime Switch", () => {
  beforeEach(() => {
    registerUserSubscriptionFetcher(null);
    window.localStorage.removeItem(SHELL_MODE_STORAGE_KEY);
    document.cookie = `${SHELL_MODE_COOKIE_NAME}=; Path=/; Max-Age=0`;
    document.documentElement.removeAttribute("data-shell-kill-switch");
    document.documentElement.setAttribute("data-layout", "nexus");
    document.documentElement.setAttribute("data-shell", DEFAULT_SHELL_KIND);
    window.history.replaceState({}, "", "/crm/leads");
  });

  afterEach(() => {
    registerUserSubscriptionFetcher(null);
    clearClientShellPreference();
    document.documentElement.removeAttribute("data-shell-kill-switch");
    document.documentElement.setAttribute("data-shell", DEFAULT_SHELL_KIND);
  });

  it("defaults synchronously to legacy-nexus without requiring QueryClientProvider and preserves data-layout=nexus", () => {
    render(
      <ShellSwitchHost>
        <div data-testid="route-body">Operational Content</div>
      </ShellSwitchHost>,
    );

    // Must render synchronously on first pass (no waitFor) for Legacy Nexus parity
    expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    expect(screen.getByTestId("shell-switch-host")).toHaveAttribute("data-shell", "legacy-nexus");
    expect(screen.getByTestId("route-body")).toHaveTextContent("Operational Content");
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");
    expect(document.documentElement.getAttribute("data-layout")).toBe("nexus");
  });

  it("switches legacy-nexus -> adaptive -> legacy-nexus under ONE provider while preserving stateful route children", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const bootstrapSpy = vi.fn();
    const routeMountSpy = vi.fn();

    function SingleSharedProvider({ children }: { children: React.ReactNode }) {
      useEffect(() => {
        bootstrapSpy();
      }, []);
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    }

    function StatefulWizardRoute() {
      const [step, setStep] = useState(1);
      const [draftName, setDraftName] = useState("");
      useEffect(() => {
        routeMountSpy();
      }, []);
      return (
        <div data-testid="live-page">
          <span data-testid="wizard-step">Step {step}</span>
          <button type="button" data-testid="advance-step" onClick={() => setStep((s) => s + 1)}>
            Next
          </button>
          <input
            aria-label="Draft Name"
            data-testid="draft-input"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
          />
        </div>
      );
    }

    render(
      <SingleSharedProvider>
        <ShellSwitchHost>
          <StatefulWizardRoute />
        </ShellSwitchHost>
      </SingleSharedProvider>,
    );

    expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    expect(bootstrapSpy).toHaveBeenCalledTimes(1);
    expect(routeMountSpy).toHaveBeenCalledTimes(1);

    // Mutate local route state before switching shell
    fireEvent.click(screen.getByTestId("advance-step"));
    fireEvent.change(screen.getByTestId("draft-input"), { target: { value: "Al-Ahly Academy" } });
    expect(screen.getByTestId("wizard-step")).toHaveTextContent("Step 2");
    expect(screen.getByTestId("draft-input")).toHaveValue("Al-Ahly Academy");

    // Switch at runtime to Adaptive shell
    act(() => {
      writeClientShellPreference("adaptive");
    });

    await waitFor(() => {
      expect(screen.getByTestId("adaptive-shell-placeholder")).toBeInTheDocument();
    });
    expect(screen.getByTestId("shell-switch-host")).toHaveAttribute("data-shell", "adaptive");
    expect(document.documentElement.getAttribute("data-shell")).toBe("adaptive");
    expect(document.documentElement.getAttribute("data-layout")).toBe("nexus");
    expect(document.getElementById("nexus-content")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-step")).toHaveTextContent("Step 2");
    expect(screen.getByTestId("draft-input")).toHaveValue("Al-Ahly Academy");
    expect(bootstrapSpy).toHaveBeenCalledTimes(1);
    expect(routeMountSpy).toHaveBeenCalledTimes(1);

    // Roll back at runtime to Legacy Nexus
    act(() => {
      writeClientShellPreference("legacy-nexus");
    });

    expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-shell-placeholder")).not.toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");
    expect(document.documentElement.getAttribute("data-layout")).toBe("nexus");
    expect(screen.getByTestId("wizard-step")).toHaveTextContent("Step 2");
    expect(screen.getByTestId("draft-input")).toHaveValue("Al-Ahly Academy");
    expect(bootstrapSpy).toHaveBeenCalledTimes(1);
    expect(routeMountSpy).toHaveBeenCalledTimes(1);
  });

  it("enforces emergency kill-switch immediately over adaptive preference and honors env parser", async () => {
    expect(isShellKillSwitchEnvEnabled("true")).toBe(true);
    expect(isShellKillSwitchEnvEnabled("1")).toBe(true);
    expect(isShellKillSwitchEnvEnabled("ON")).toBe(true);
    expect(isShellKillSwitchEnvEnabled("false")).toBe(false);
    expect(isShellKillSwitchEnvEnabled(undefined)).toBe(false);
    expect(
      resolveRuntimeShell({
        killSwitchActive: true,
        adaptiveEntitled: true,
        preference: "adaptive",
      }),
    ).toBe("legacy-nexus");

    act(() => {
      writeClientShellPreference("adaptive");
    });

    render(
      <ShellSwitchHost>
        <div>Protected Content</div>
      </ShellSwitchHost>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("adaptive-shell-placeholder")).toBeInTheDocument();
    });

    // Activate DOM kill-switch stamped by SSR SCRIPE_SHELL_KILL_SWITCH
    act(() => {
      document.documentElement.setAttribute("data-shell-kill-switch", "true");
    });

    await waitFor(() => {
      expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    });
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");
  });

  it("loads current-scope subscription entitlement before selecting adaptive and enforces denial", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let resolveFetch:
      | ((val: {
          features: Array<{ featureKey: string; value: string; valueType: string }>;
        }) => void)
      | null = null;
    const fetcher = vi.fn(
      () =>
        new Promise<{ features: Array<{ featureKey: string; value: string; valueType: string }> }>(
          (resolve) => {
            resolveFetch = resolve;
          },
        ),
    );
    registerUserSubscriptionFetcher(fetcher);

    act(() => {
      writeClientShellPreference("adaptive");
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ShellSwitchHost>
          <div>Entitled Content</div>
        </ShellSwitchHost>
      </QueryClientProvider>,
    );

    // While entitlement fetch is in-flight, ShellSwitchHost holds safely on Legacy Nexus
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");

    // Resolve with explicit denial -> stays on Legacy Nexus
    await act(async () => {
      resolveFetch?.({
        features: [
          { featureKey: SHELL_ADAPTIVE_FEATURE_KEY, value: "false", valueType: "Boolean" },
        ],
      });
    });

    expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");

    // Updating current-scope ("host") cache to enabled unlocks Adaptive live
    act(() => {
      queryClient.setQueryData(["user-subscription", "me", "host"], {
        features: [{ featureKey: SHELL_ADAPTIVE_FEATURE_KEY, value: "true", valueType: "Boolean" }],
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId("adaptive-shell-placeholder")).toBeInTheDocument();
    });
    expect(document.documentElement.getAttribute("data-shell")).toBe("adaptive");
  });

  it("retains live preference override if localStorage.setItem throws while stale storage remains readable", async () => {
    window.localStorage.setItem(SHELL_MODE_STORAGE_KEY, "legacy-nexus");
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });

    try {
      render(
        <ShellSwitchHost>
          <div>Storage Resilience</div>
        </ShellSwitchHost>,
      );
      expect(screen.getByTestId("nexus-layout-shell")).toBeInTheDocument();

      act(() => {
        writeClientShellPreference("adaptive");
      });

      expect(readClientShellPreference()).toBe("adaptive");
      await waitFor(() => {
        expect(screen.getByTestId("adaptive-shell-placeholder")).toBeInTheDocument();
      });
    } finally {
      setItemSpy.mockRestore();
    }
  });

  it("restores data-shell=legacy-nexus on unmount and survives dom-applicator without clobbering", async () => {
    act(() => {
      writeClientShellPreference("adaptive");
    });

    const { unmount } = render(
      <ShellSwitchHost>
        <div>Operational Route</div>
      </ShellSwitchHost>,
    );

    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-shell")).toBe("adaptive");
    });

    // Settings DOM applicator writes data-layout="nexus" without overwriting data-shell
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    try {
      applySettingsToDOM(defaultSettings);
      expect(document.documentElement.getAttribute("data-layout")).toBe("nexus");
      expect(document.documentElement.getAttribute("data-shell")).toBe("adaptive");
    } finally {
      rafSpy.mockRestore();
    }

    // Leaving operational workspace (/hub, /studio, (account), (auth)) resets html[data-shell]
    unmount();
    expect(document.documentElement.getAttribute("data-shell")).toBe("legacy-nexus");
  });

  it("keeps adaptive-shell.css strictly scoped with valid focus token and src/modules free of nexus imports", () => {
    const cssPath = path.resolve(process.cwd(), "src/shell/adaptive-shell.css");
    const cssRaw = fs.readFileSync(cssPath, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    const selectorHeaders = Array.from(cssRaw.matchAll(/([^{}]+)\{/g)).map((m) => m[1].trim());
    expect(selectorHeaders.length).toBeGreaterThan(0);
    for (const header of selectorHeaders) {
      for (const selector of header.split(",")) {
        expect(selector.trim().startsWith('html[data-shell="adaptive"]')).toBe(true);
      }
    }
    expect(cssRaw).not.toContain("--nx-focus-ring");
    expect(cssRaw).toContain("--shadow-nx-focus");

    const modulesDir = path.resolve(process.cwd(), "src/modules");
    const moduleFiles = collectTsFiles(modulesDir);
    const offenders = moduleFiles.filter((filePath) =>
      fs.readFileSync(filePath, "utf-8").includes("@core/ui/layout/nexus"),
    );
    expect(offenders).toEqual([]);
  });
});
