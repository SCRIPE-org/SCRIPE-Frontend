import React from "react";
import { act, cleanup, render, renderHook } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
// Load real dictionaries during test collection. AppProvider still mounts its
// lazy preview provider, without timing compilation of all workspace locales.
import "@core/locales/module-registry";
import { en, ar } from "@modules/customization/studio/locales";

const mockPathname = vi.fn(() => "/studio-preview");
const mockGetSessionDownloadUrl = vi.fn(async (url: string) => `https://resolved.invalid/${url}`);
const privilegedSpies = {
  serviceProvider: vi.fn(),
  settingsProvider: vi.fn(),
  navigationProvider: vi.fn(),
  workspaceProvider: vi.fn(),
  routeGuard: vi.fn(),
  permissionProvider: vi.fn(),
  tenantContextProvider: vi.fn(),
  authRefreshProvider: vi.fn(),
  signalrProvider: vi.fn(),
  notificationProvider: vi.fn(),
  themeProvider: vi.fn(),
};

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => mockPathname(),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/services/media-session.service", () => ({
  getSessionDownloadUrl: (url: string) => mockGetSessionDownloadUrl(url),
  isApiRelativePath: (url: string) => url.startsWith("/"),
}));

vi.mock("@core/providers/theme-provider", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.themeProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/service-provider", () => ({
  ServiceProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.serviceProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/settings-provider", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/providers/settings-provider")>();
  return {
    ...actual,
    SettingsProvider: ({ children }: { children: React.ReactNode }) => {
      privilegedSpies.settingsProvider();
      return <>{children}</>;
    },
  };
});
vi.mock("@core/providers/navigation-provider", () => ({
  NavigationProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.navigationProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/workspace-provider", () => ({
  WorkspaceProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.workspaceProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/route-guard", () => ({
  RouteGuard: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.routeGuard();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/permission-provider", () => ({
  PermissionProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.permissionProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/tenant-context-provider", () => ({
  TenantContextProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.tenantContextProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/auth-refresh-provider", () => ({
  AuthRefreshProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.authRefreshProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/signalr-provider", () => ({
  SignalRProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.signalrProvider();
    return <>{children}</>;
  },
}));
vi.mock("@core/providers/notification-provider", () => ({
  NotificationSignalRProvider: ({ children }: { children: React.ReactNode }) => {
    privilegedSpies.notificationProvider();
    return <>{children}</>;
  },
}));

vi.mock("@modules/auth", () => ({}));
vi.mock("@modules/identity", () => ({}));
vi.mock("@modules/customization", () => ({}));
vi.mock("@modules/entitlements", () => ({}));
vi.mock("@/modules/custom-fields/custom-fields/bootstrap", () => ({}));

import { AppProvider } from "@core/providers/app-provider";
import { useIsIsolatedPreview } from "@core/providers/isolated-preview-context";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { useI18n } from "@core/providers/i18n-provider";
import {
  isTrustedPreviewIframeMessage,
  postToPreviewParent,
} from "@core/common/postmessage-security";
import { StudioPreview } from "../StudioPreview";
import { DashboardLayoutPreview } from "../DashboardLayoutPreview";
import { STUDIO_MSG, useStudioBridge } from "../../hooks/useStudioBridge";
import { DEFAULT_DRAFT, type DashboardThemeSettings } from "../../../domain/entities/StudioDraft";

function PreviewProbeChild() {
  const isIsolated = useIsIsolatedPreview();
  const brandLogo = useResolvedFileUrl("/brand/app-logo-1024.png");
  const privateFile = useResolvedFileUrl("/api/files/secret-tenant-logo");
  const { setLanguage, language, t } = useI18n();
  return (
    <div>
      <span data-testid="isolated">{String(isIsolated)}</span>
      <span data-testid="brand-logo">{brandLogo}</span>
      <span data-testid="private-file">{privateFile}</span>
      <span data-testid="visibility">{t("studio.block.opt.hideBlock")}</span>
      <span data-testid="lang">{language}</span>
      <button type="button" onClick={() => setLanguage("ar")}>
        switch-ar
      </button>
    </div>
  );
}

describe("Preview iframe sandbox and AppProvider route containment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.values(privilegedSpies).forEach((spy) => spy.mockClear());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("hardens StudioPreview iframe to sandbox='allow-scripts' without allow-same-origin", () => {
    const iframeRef = React.createRef<HTMLIFrameElement>();
    const { container } = render(
      <StudioPreview
        iframeRef={iframeRef}
        deviceSize="desktop"
        setDeviceSize={vi.fn()}
        activeAuthPage="login"
        isPreviewReady={false}
        onIframeLoad={vi.fn()}
      />,
    );

    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("sandbox")).toBe("allow-scripts");
    expect(iframe?.getAttribute("sandbox")).not.toContain("allow-same-origin");
  });

  it("hardens DashboardLayoutPreview iframe to sandbox='allow-scripts' and completes MessageChannel port handshake", async () => {
    const settings: DashboardThemeSettings = {
      ...DEFAULT_DRAFT.dashboardSettings,
      layoutTemplate: "modern",
    };

    const { container } = render(<DashboardLayoutPreview settings={settings} />);
    const iframe = container.querySelector("iframe") as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute("sandbox")).toBe("allow-scripts");
    expect(iframe.getAttribute("sandbox")).not.toContain("allow-same-origin");

    const mockChildWindow = {} as Window;
    Object.defineProperty(iframe, "contentWindow", {
      value: mockChildWindow,
      configurable: true,
    });

    const channel = new MessageChannel();
    const received: unknown[] = [];
    channel.port1.onmessage = (ev) => received.push(ev.data);

    // Reject spoofed cross-origin message
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://evil.example",
          source: mockChildWindow,
          data: { type: "DASHBOARD_PREVIEW_READY" },
        }),
      );
    });
    expect(received).toHaveLength(0);

    // Accept sandboxed opaque-origin ("null") handshake ONLY from exact iframe.contentWindow
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "null",
          source: mockChildWindow,
          data: { type: "DASHBOARD_PREVIEW_READY" },
          ports: [channel.port2],
        }),
      );
    });

    await vi.waitFor(() => {
      expect(received.length).toBeGreaterThanOrEqual(1);
    });
    expect((received[0] as { type: string }).type).toBe("DASHBOARD_SETTINGS_UPDATE");
    channel.port1.close();
  });

  it("delivers Studio bridge drafts across MessageChannel when sandboxed iframe sends opaque-origin READY", async () => {
    const { result } = renderHook(() => useStudioBridge());
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    const mockChildWindow = { postMessage: vi.fn() } as unknown as Window;
    Object.defineProperty(iframe, "contentWindow", {
      value: mockChildWindow,
      configurable: true,
    });
    (result.current.iframeRef as { current: HTMLIFrameElement | null }).current = iframe;

    const channel = new MessageChannel();
    const received: unknown[] = [];
    channel.port1.onmessage = (ev) => received.push(ev.data);

    // Untrusted non-iframe window must be ignored even with origin "null"
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "null",
          source: {} as Window,
          data: { type: STUDIO_MSG.PREVIEW_READY },
        }),
      );
    });
    expect(result.current.isPreviewReady).toBe(false);

    // Valid sandboxed iframe with exact source + MessageChannel port
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "null",
          source: mockChildWindow,
          data: { type: STUDIO_MSG.PREVIEW_READY },
          ports: [channel.port2],
        }),
      );
    });
    expect(result.current.isPreviewReady).toBe(true);

    act(() => {
      result.current.resetPreview();
    });
    await vi.waitFor(() => {
      expect(received).toContainEqual({ type: STUDIO_MSG.RESET });
    });

    // Unsandboxed non-iframe origin "null" fails closed
    const unsandboxed = document.createElement("iframe");
    Object.defineProperty(unsandboxed, "contentWindow", {
      value: mockChildWindow,
      configurable: true,
    });
    expect(
      isTrustedPreviewIframeMessage(
        new MessageEvent("message", { origin: "null", source: mockChildWindow }),
        unsandboxed,
      ),
    ).toBe(false);
    channel.port1.close();
  });

  it.each(["/studio-preview", "/dashboard-preview"])(
    "detaches %s from auth, settings, API, storage, cookie, and SignalR providers in AppProvider",
    async (previewRoute) => {
      mockPathname.mockReturnValue(previewRoute);
      const setItemSpy = vi.spyOn(window.localStorage, "setItem");

      const { getByTestId, getByText, findByTestId } = render(
        <AppProvider initialLanguage="en">
          <PreviewProbeChild />
        </AppProvider>,
      );

      expect(await findByTestId("isolated", {}, { timeout: 15000 })).toHaveTextContent("true");
      expect(getByTestId("brand-logo")).toHaveTextContent("/brand/app-logo-1024.png");
      expect(getByTestId("private-file")).toHaveTextContent("");
      expect(mockGetSessionDownloadUrl).not.toHaveBeenCalled();

      // Verify privileged root providers NEVER mounted
      Object.values(privilegedSpies).forEach((spy) => {
        expect(spy).not.toHaveBeenCalled();
      });

      expect(getByTestId("visibility")).toHaveTextContent(en.studio.block.opt.hideBlock);
      // Language switch updates in-memory view only without mutating storage
      act(() => {
        getByText("switch-ar").click();
      });
      expect(getByTestId("lang")).toHaveTextContent("ar");
      expect(getByTestId("visibility")).toHaveTextContent(ar.studio.block.opt.hideBlock);
      expect(setItemSpy).not.toHaveBeenCalled();
    },
  );

  it("never passes wildcard '*' in postToPreviewParent", () => {
    const originalParent = window.parent;
    const postSpy = vi.fn();
    Object.defineProperty(window, "parent", {
      value: { postMessage: postSpy },
      configurable: true,
    });

    const sent = postToPreviewParent({ type: "SCRIPE_PREVIEW_READY" });
    expect(sent).toBe(true);
    expect(postSpy).toHaveBeenCalledWith({ type: "SCRIPE_PREVIEW_READY" }, window.location.origin);
    expect(postSpy.mock.calls[0]?.[1]).not.toBe("*");

    Object.defineProperty(window, "parent", {
      value: originalParent,
      configurable: true,
    });
  });

  it("re-hydrates replacement MessageChannel ports across StrictMode READY replays in DashboardLayoutPreview", async () => {
    const { container } = render(
      <DashboardLayoutPreview
        settings={{ ...DEFAULT_DRAFT.dashboardSettings, layoutTemplate: "minimal" }}
      />,
    );
    const iframe = container.querySelector("iframe") as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    const mockChildWindow = {} as Window;
    Object.defineProperty(iframe, "contentWindow", {
      value: mockChildWindow,
      configurable: true,
    });

    const channel1 = new MessageChannel();
    const received1: unknown[] = [];
    channel1.port1.onmessage = (ev) => received1.push(ev.data);

    const channel2 = new MessageChannel();
    const received2: unknown[] = [];
    channel2.port1.onmessage = (ev) => received2.push(ev.data);

    // Simulate child first READY -> port 1 closed on replay -> second READY on port 2
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "null",
          source: mockChildWindow,
          data: { type: "DASHBOARD_PREVIEW_READY" },
          ports: [channel1.port2],
        }),
      );
    });
    channel1.port1.close();

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "null",
          source: mockChildWindow,
          data: { type: "DASHBOARD_PREVIEW_READY" },
          ports: [channel2.port2],
        }),
      );
    });

    await vi.waitFor(() => {
      expect(
        received2.some((m) => (m as { type?: string })?.type === "DASHBOARD_SETTINGS_UPDATE"),
      ).toBe(true);
    });
    channel2.port1.close();
  });
});
