import React from "react";
import { render, screen, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  registerAuthContainerProvider,
  resetAuthContainerProviderForTesting,
  type CoreAuthServices,
} from "@core/services/auth-container-registry";
import { ServiceProvider, useServices } from "../service-provider";

const mockSetRefreshHandler = vi.fn();
const mockSetLogoutHandler = vi.fn();

vi.mock("@core/di", () => ({
  getCoreContainer: () => ({
    apiService: {
      setRefreshHandler: mockSetRefreshHandler,
      setLogoutHandler: mockSetLogoutHandler,
    },
    publicApiService: { get: vi.fn() },
    notificationService: { notify: vi.fn() },
    navigationRepository: { getNavigation: vi.fn() },
  }),
}));

function ServiceInspector() {
  const { authRepository, authService, ssoRepository } = useServices();
  return (
    <div
      data-testid="inspector"
      data-has-repo={String(Boolean(authRepository))}
      data-has-service={String(Boolean(authService))}
      data-has-sso={String(Boolean(ssoRepository))}
    />
  );
}

describe("ServiceProvider auth container registry inversion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthContainerProviderForTesting();
  });

  afterEach(() => {
    resetAuthContainerProviderForTesting();
  });

  it("synchronously provides registered auth services and wires API auth handlers", () => {
    const fakeAuthServices = {
      authService: { kind: "auth-service" },
      authRepository: {
        kind: "auth-repo",
        refreshToken: vi.fn().mockResolvedValue({ kind: "ok", value: { accessToken: "tok" } }),
        clearTokens: vi.fn(),
      },
      tenantResolutionRepository: { kind: "tenant-repo" },
      ssoRepository: { kind: "sso-repo" },
      passwordResetRepository: { kind: "reset-repo" },
      accountSetupRepository: { kind: "setup-repo" },
    } as unknown as CoreAuthServices;

    registerAuthContainerProvider(() => fakeAuthServices);

    render(
      <ServiceProvider>
        <ServiceInspector />
      </ServiceProvider>,
    );

    const el = screen.getByTestId("inspector");
    expect(el.getAttribute("data-has-repo")).toBe("true");
    expect(el.getAttribute("data-has-service")).toBe("true");
    expect(el.getAttribute("data-has-sso")).toBe("true");
    expect(mockSetRefreshHandler).not.toHaveBeenCalled();
  });

  it("resolves deferred proxy delegates without crashing when mounted before registry population", async () => {
    const dynamicLogout = vi.fn().mockResolvedValue(undefined);
    const repoRef: { current: CoreAuthServices["authRepository"] | null } = { current: null };

    function RepoCapture({
      onCapture,
    }: {
      onCapture: (repo: CoreAuthServices["authRepository"]) => void;
    }) {
      const { authRepository } = useServices();
      React.useEffect(() => {
        onCapture(authRepository);
      }, [authRepository, onCapture]);
      return <div data-testid="captured">{String(Boolean(authRepository))}</div>;
    }

    render(
      <ServiceProvider>
        <RepoCapture
          onCapture={(repo) => {
            repoRef.current = repo;
          }}
        />
      </ServiceProvider>,
    );

    expect(screen.getByTestId("captured")).toHaveTextContent("true");

    // 1. Thenable & symbol guard: returning proxy from async resolveRepo() must not coerce via .then
    const rawProxy = repoRef.current as unknown as Record<PropertyKey, unknown>;
    expect(rawProxy.then).toBeUndefined();
    expect(rawProxy.catch).toBeUndefined();
    expect(rawProxy.finally).toBeUndefined();
    expect(rawProxy[Symbol.toStringTag]).toBeUndefined();
    const resolveRepoAsync = async () => repoRef.current;
    await expect(resolveRepoAsync()).resolves.toBe(repoRef.current);

    // 2. Sync boolean & void methods must stay synchronous (never returning truthy Promises) before registration
    expect(repoRef.current!.hasToken()).toBe(false);
    expect(repoRef.current!.isAuthenticated()).toBe(false);
    expect(repoRef.current!.clearTokens()).toBeUndefined();
    expect(repoRef.current!.clearSessionOnLoginMount()).toBeUndefined();
    expect(repoRef.current!.clearNavigationCaches()).toBeUndefined();

    // Register provider after mount and invoke method through deferred proxy
    registerAuthContainerProvider(
      () =>
        ({
          authService: {},
          authRepository: { logout: dynamicLogout, clearTokens: vi.fn() },
          tenantResolutionRepository: {},
          ssoRepository: {},
          passwordResetRepository: {},
          accountSetupRepository: {},
        }) as unknown as CoreAuthServices,
    );

    await act(async () => {
      await repoRef.current!.logout("app");
    });

    expect(dynamicLogout).toHaveBeenCalledWith("app");
  });

  it("clears cached deferred loader promise if dynamic auth import rejects so later calls retry cleanly", async () => {
    vi.resetModules();

    let shouldFailLoad = true;
    const retriedLogout = vi.fn().mockResolvedValue(undefined);
    const mockGetAuthContainer = vi.fn(() => {
      if (shouldFailLoad) {
        throw new Error("Transient chunk load error");
      }
      return {
        authService: {},
        authRepository: { logout: retriedLogout },
        tenantResolutionRepository: {},
        ssoRepository: {},
        passwordResetRepository: {},
        accountSetupRepository: {},
      };
    });

    vi.doMock("@modules/auth/di", () => ({
      getAuthContainer: mockGetAuthContainer,
    }));

    const registryMod = await import("@core/services/auth-container-registry");
    registryMod.resetAuthContainerProviderForTesting();
    const { ServiceProvider: FreshServiceProvider, useServices: useFreshServices } =
      await import("../service-provider");

    const repoRef: { current: CoreAuthServices["authRepository"] | null } = { current: null };

    function Capture({
      onCapture,
    }: {
      onCapture: (repo: CoreAuthServices["authRepository"]) => void;
    }) {
      const { authRepository } = useFreshServices();
      React.useEffect(() => {
        onCapture(authRepository);
      }, [authRepository, onCapture]);
      return null;
    }

    render(
      <FreshServiceProvider>
        <Capture
          onCapture={(repo) => {
            repoRef.current = repo;
          }}
        />
      </FreshServiceProvider>,
    );

    // Trigger deferred invocation while dynamic load fails (on-mount preload also rejected)
    await expect(repoRef.current!.logout("app")).rejects.toThrow("Transient chunk load error");

    // Once transient error resolves, cleared cache must allow the retry to succeed
    shouldFailLoad = false;
    await expect(repoRef.current!.logout("app")).resolves.toBeUndefined();
    expect(retriedLogout).toHaveBeenCalledWith("app");

    vi.doUnmock("@modules/auth/di");
  });
});
