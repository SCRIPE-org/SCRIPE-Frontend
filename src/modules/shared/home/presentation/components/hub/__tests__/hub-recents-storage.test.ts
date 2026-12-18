import { beforeEach, describe, expect, it } from "vitest";
import {
  buildHubRecentsScopeKey,
  clearAllScopedHubRecents,
  HUB_RECENTS_STORAGE_KEY,
  MAX_HUB_RECENTS,
  mergeAuthorizedHubRecents,
  readScopedHubRecents,
  recordScopedHubRecent,
} from "../hub-recents-storage";
import { buildWorkspaceVesselStyle, resolveWorkspaceVesselHues } from "../workspace-hue";

function installInMemoryStorage() {
  const backing = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
      removeItem: (k: string) => {
        backing.delete(k);
      },
      clear: () => backing.clear(),
    },
  });
}

describe("hub-recents-storage & workspace-hue — SCRIPE-824 Isolation & Contrast", () => {
  beforeEach(() => {
    installInMemoryStorage();
    clearAllScopedHubRecents();
  });

  it("isolates recently opened workspaces strictly by (tenantId + actorId) with zero cross-tenant or cross-actor leakage", () => {
    expect(buildHubRecentsScopeKey("tenant-a", "alice")).toBe("tenant-a::alice");
    expect(buildHubRecentsScopeKey(null, "alice")).toBe("platform::alice");
    expect(buildHubRecentsScopeKey("tenant-a", "")).toBeNull();

    // Alice opens workspaces in Tenant A
    recordScopedHubRecent("tenant-a", "alice", "crm", 1000);
    recordScopedHubRecent("tenant-a", "alice", "venue", 2000);

    // Alice switches to Tenant B -> Tenant A bucket stays intact, Tenant B starts isolated
    recordScopedHubRecent("tenant-b", "alice", "finance", 3000);
    expect(readScopedHubRecents("tenant-a", "alice").map((e) => e.workspaceKey)).toEqual([
      "venue",
      "crm",
    ]);
    expect(readScopedHubRecents("tenant-b", "alice").map((e) => e.workspaceKey)).toEqual([
      "finance",
    ]);

    // Bob logs into Tenant A -> zero leakage from Alice
    expect(readScopedHubRecents("tenant-a", "bob")).toEqual([]);

    // Cap enforcement at MAX_HUB_RECENTS (6)
    for (let i = 1; i <= 8; i++) {
      recordScopedHubRecent("tenant-a", "bob", `ws-${i}`, i * 100);
    }
    const bobRecents = readScopedHubRecents("tenant-a", "bob");
    expect(bobRecents).toHaveLength(MAX_HUB_RECENTS);
    expect(bobRecents[0]?.workspaceKey).toBe("ws-8");

    // Authorization filter strips revoked/locked workspaces
    const unlocked = new Map<string, string>([
      ["ws-8", "Workspace 8"],
      ["ws-5", "Workspace 5"],
    ]);
    const merged = mergeAuthorizedHubRecents(bobRecents, ["ws-revoked", "ws-5"], unlocked);
    expect(merged.map((m) => m.workspaceKey)).toEqual(["ws-8", "ws-5"]);

    clearAllScopedHubRecents();
    expect(window.localStorage.getItem(HUB_RECENTS_STORAGE_KEY)).toBeNull();
  });

  it("derives WCAG-safe theme-aware --wc (L0.72) and --wi (L0.46) with chroma clamping and neutral fallback", () => {
    const neutral = resolveWorkspaceVesselHues(null, null);
    expect(neutral.darkAccent).toContain("oklch(0.76");
    expect(neutral.lightInk).toContain("oklch(0.44");

    // Clamps extreme chroma to 0.18 and normalizes negative hue
    const clamped = resolveWorkspaceVesselHues(-30, 0.99);
    expect(clamped.darkAccent).toBe("oklch(0.72 0.180 330.0)");
    expect(clamped.lightInk).toBe("oklch(0.46 0.180 330.0)");

    const style = buildWorkspaceVesselStyle(145, 0.14) as Record<string, string>;
    expect(style["--wc"]).toBe("oklch(0.72 0.140 145.0)");
    expect(style["--wi"]).toBe("oklch(0.46 0.140 145.0)");
  });
});
