import React from "react";
import { renderToString } from "react-dom/server";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_HUB_KIND,
  HUB_MODE_COOKIE_NAME,
  HUB_MODE_STORAGE_KEY,
  clearClientHubPreference,
  isHubKillSwitchEnvEnabled,
  parseHubKind,
  readClientHubPreference,
  resolveRuntimeHub,
  writeClientHubPreference,
} from "@core/ui/layout/shared/hub-switch-config";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/common/logger", () => ({
  appLogger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock("../../views/WorkspaceHubView", () => ({
  WorkspaceHubView: () => <div data-testid="mock-adaptive-hub">Adaptive V05.1 Hub</div>,
}));

vi.mock("../LegacyWorkspaceHubView", () => ({
  LegacyWorkspaceHubView: () => <div data-testid="mock-legacy-hub">Legacy pre-V05.1 Hub</div>,
}));

import { HubSwitchHost } from "../HubSwitchHost";
import { LegacyHubLaunchpadFallback } from "../LegacyHubLaunchpadFallback";

function clearHubCookies(): void {
  document.cookie = `${HUB_MODE_COOKIE_NAME}=; Path=/; Max-Age=0`;
}

function ThrowingAdaptiveHub(): React.ReactElement {
  throw new Error("Simulated adaptive hub render failure");
}

function createStorageStub(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("hub-switch-config — runtime 3-tier Hub switch", () => {
  const originalLocalStorage = window.localStorage;

  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: createStorageStub(),
      configurable: true,
      writable: true,
    });
    clearHubCookies();
    window.history.replaceState({}, "", "/hub");
    document.documentElement.removeAttribute("data-hub-kill-switch");
    document.documentElement.removeAttribute("data-hub");
  });

  afterEach(() => {
    clearHubCookies();
    Object.defineProperty(window, "localStorage", {
      value: originalLocalStorage,
      configurable: true,
      writable: true,
    });
    window.history.replaceState({}, "", "/hub");
    document.documentElement.removeAttribute("data-hub-kill-switch");
    document.documentElement.removeAttribute("data-hub");
  });

  it("parses valid hub kinds and rejects untrusted values", () => {
    expect(parseHubKind("adaptive")).toBe("adaptive");
    expect(parseHubKind(" LEGACY ")).toBe("legacy");
    expect(parseHubKind("v06")).toBeNull();
    expect(parseHubKind(null)).toBeNull();
    expect(DEFAULT_HUB_KIND).toBe("adaptive");
  });

  it("evaluates SCRIPE_HUB_KILL_SWITCH truthy values strictly", () => {
    expect(isHubKillSwitchEnvEnabled("1")).toBe(true);
    expect(isHubKillSwitchEnvEnabled("true")).toBe(true);
    expect(isHubKillSwitchEnvEnabled("YES")).toBe(true);
    expect(isHubKillSwitchEnvEnabled("on")).toBe(true);
    expect(isHubKillSwitchEnvEnabled("0")).toBe(false);
    expect(isHubKillSwitchEnvEnabled("false")).toBe(false);
    expect(isHubKillSwitchEnvEnabled(undefined)).toBe(false);
  });

  it("resolves precedence: kill-switch > preference > default adaptive", () => {
    expect(resolveRuntimeHub({})).toBe("adaptive");
    expect(resolveRuntimeHub({ preference: "legacy" })).toBe("legacy");
    expect(resolveRuntimeHub({ preference: "adaptive" })).toBe("adaptive");
    expect(resolveRuntimeHub({ killSwitchActive: true, preference: "adaptive" })).toBe("legacy");
    expect(resolveRuntimeHub({ killSwitchActive: true, preference: null })).toBe("legacy");
  });

  it("reads ?hub= query param over localStorage and cookie", () => {
    writeClientHubPreference("adaptive");
    expect(readClientHubPreference()).toBe("adaptive");
    expect(window.localStorage.getItem(HUB_MODE_STORAGE_KEY)).toBe("adaptive");
    expect(document.cookie).toContain(`${HUB_MODE_COOKIE_NAME}=adaptive`);

    window.history.replaceState({}, "", "/hub?hub=legacy");
    expect(readClientHubPreference()).toBe("legacy");

    clearClientHubPreference();
    window.history.replaceState({}, "", "/hub");
    expect(readClientHubPreference()).toBeNull();
  });
});

describe("HubSwitchHost — Protected Legacy /hub Rollback & Live Switching", () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearHubCookies();
    window.history.replaceState({}, "", "/hub");
    document.documentElement.removeAttribute("data-hub-kill-switch");
    document.documentElement.removeAttribute("data-hub");
  });

  afterEach(() => {
    window.localStorage.clear();
    clearHubCookies();
    window.history.replaceState({}, "", "/hub");
    document.documentElement.removeAttribute("data-hub-kill-switch");
    document.documentElement.removeAttribute("data-hub");
    vi.restoreAllMocks();
  });

  it("renders the shipped V05.1 Adaptive Hub by default", () => {
    render(<HubSwitchHost />);

    const host = screen.getByTestId("hub-switch-host");
    expect(host).toHaveAttribute("data-hub", "adaptive");
    expect(document.documentElement.dataset.hub).toBe("adaptive");
    expect(screen.getByTestId("mock-adaptive-hub")).toBeInTheDocument();
  });

  it("switches live between adaptive and legacy when scr_hub_mode changes without reload", async () => {
    render(<HubSwitchHost />);
    expect(screen.getByTestId("mock-adaptive-hub")).toBeInTheDocument();

    act(() => {
      writeClientHubPreference("legacy");
    });

    expect(screen.getByTestId("hub-switch-host")).toHaveAttribute("data-hub", "legacy");
    expect(document.documentElement.dataset.hub).toBe("legacy");
    expect(await screen.findByTestId("mock-legacy-hub")).toBeInTheDocument();

    act(() => {
      writeClientHubPreference("adaptive");
    });

    expect(screen.getByTestId("hub-switch-host")).toHaveAttribute("data-hub", "adaptive");
    expect(screen.getByTestId("mock-adaptive-hub")).toBeInTheDocument();
  });

  it("forces Legacy Hub immediately when html[data-hub-kill-switch='true'] is active", async () => {
    document.documentElement.setAttribute("data-hub-kill-switch", "true");

    render(<HubSwitchHost preferenceOverride="adaptive" />);

    expect(screen.getByTestId("hub-switch-host")).toHaveAttribute("data-hub", "legacy");
    expect(await screen.findByTestId("mock-legacy-hub")).toBeInTheDocument();
  });

  it("automatically falls back to Legacy Hub if Adaptive Hub throws inside error boundary", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<HubSwitchHost adaptiveSlot={<ThrowingAdaptiveHub />} />);

    expect(screen.getByTestId("hub-switch-host")).toHaveAttribute("data-hub", "legacy");
    expect(await screen.findByTestId("mock-legacy-hub")).toBeInTheDocument();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it("renders LegacyHubLaunchpadFallback with valid non-spinner loading landmark", () => {
    render(<LegacyHubLaunchpadFallback />);

    const fallback = screen.getByTestId("legacy-hub-launchpad-fallback");
    expect(fallback.tagName).toBe("DIV");
    expect(fallback).toHaveAttribute("aria-busy", "true");
    expect(fallback.querySelector("output.sr-only")).not.toBeNull();
  });

  it("SSR-renders data-hub='legacy' without mounting Adaptive Hub when server snapshots activate Legacy", () => {
    const killSwitchHtml = renderToString(<HubSwitchHost initialKillSwitchActive={true} />);
    expect(killSwitchHtml).toContain('data-hub="legacy"');
    expect(killSwitchHtml).not.toContain("mock-adaptive-hub");

    const cookieHtml = renderToString(<HubSwitchHost initialPreference="legacy" />);
    expect(cookieHtml).toContain('data-hub="legacy"');
    expect(cookieHtml).not.toContain("mock-adaptive-hub");
  });
});
