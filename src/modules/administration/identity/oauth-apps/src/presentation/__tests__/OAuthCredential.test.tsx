import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOAuthAppDetailViewModel } from "../viewmodels/useOAuthAppDetailViewModel";
import { useOAuthAppsViewModel } from "../viewmodels/useOAuthAppsViewModel";

const { scope, create, regenerateSecret, push, success, failure } = vi.hoisted(() => ({
  scope: { tenantScope: "tenant-a", epoch: 1, isScopeReady: true },
  create: vi.fn(),
  regenerateSecret: vi.fn(),
  push: vi.fn(),
  success: vi.fn(),
  failure: vi.fn(),
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  isContextEpochStale: (value: number) => scope.epoch !== value,
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success, error: failure }),
}));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@core/crud/hooks/useCrudViewModel", () => ({ useCrudViewModel: () => ({}) }));
vi.mock("@modules/identity/di", () => ({
  identityContainer: {
    oauthAppRepository: {
      create,
      regenerateSecret,
      getById: async () => null,
    },
  },
}));

const marker = "synthetic-one-time-value";
const rotated = { clientId: "app", newClientSecret: marker };
function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  function checkCaches() {
    const states = [...client.getMutationCache().getAll(), ...client.getQueryCache().getAll()].map(
      (entry) => entry.state,
    );
    expect(JSON.stringify([states, success.mock.calls, failure.mock.calls])).not.toContain(marker);
  }
  return { wrapper, checkCaches };
}

describe("OAuth credential lifetime", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.assign(scope, { tenantScope: "tenant-a", epoch: 1, isScopeReady: true });
    create.mockResolvedValue({ id: "record", clientId: "app", clientSecret: marker });
    regenerateSecret.mockResolvedValue(rotated);
  });

  it("reveals a new private credential once without caching the creation response", async () => {
    const { wrapper, checkCaches } = setup();
    const { result } = renderHook(() => useOAuthAppDetailViewModel(), { wrapper });
    act(() => {
      result.current.save();
    });
    await waitFor(() => expect(result.current.generatedSecret?.secret).toBe(marker));
    expect(push).not.toHaveBeenCalled();
    act(() => {
      result.current.clearGeneratedSecret();
    });
    expect(result.current.generatedSecret).toBeNull();
    expect(push).toHaveBeenCalledWith("/settings/oauth-apps/record");
    checkCaches();
  });

  it("navigates directly after a public registration", async () => {
    create.mockResolvedValue({ id: "public", clientId: "app", clientSecret: null });
    const { wrapper } = setup();
    const { result } = renderHook(() => useOAuthAppDetailViewModel(), { wrapper });
    act(() => {
      result.current.updateField("clientType", "public");
    });
    act(() => {
      result.current.save();
    });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/settings/oauth-apps/public"));
    expect(result.current.generatedSecret).toBeNull();
  });

  it("drops a rotated value when the detail changes and never restores it", async () => {
    const { wrapper, checkCaches } = setup();
    const { result, rerender } = renderHook((id: string) => useOAuthAppDetailViewModel(id), {
      wrapper,
      initialProps: "first",
    });
    act(() => {
      result.current.regenerateSecret();
    });
    await waitFor(() => expect(result.current.generatedSecret?.secret).toBe(marker));
    rerender("second");
    expect(result.current.generatedSecret).toBeNull();
    rerender("first");
    expect(result.current.generatedSecret).toBeNull();
    checkCaches();
  });

  it("discards a delayed list rotation across an authority change", async () => {
    const { wrapper, checkCaches } = setup();
    let finish!: (value: typeof rotated) => void;
    regenerateSecret.mockReturnValue(
      new Promise<typeof rotated>((resolve) => {
        finish = resolve;
      }),
    );
    const { result, rerender } = renderHook(() => useOAuthAppsViewModel(), { wrapper });
    act(() => {
      result.current.handleRegenerateSecret("record");
    });
    await waitFor(() => expect(regenerateSecret).toHaveBeenCalledOnce());
    scope.epoch++;
    rerender();
    await act(async () => {
      finish(rotated);
    });
    await waitFor(() => expect(result.current.isRegenerating).toBe(false));
    expect(result.current.generatedSecret).toBeNull();
    expect(success).not.toHaveBeenCalled();
    checkCaches();
  });

  it("clears the list reveal on logout and refuses unresolved scope", async () => {
    const { wrapper, checkCaches } = setup();
    const { result, rerender } = renderHook(() => useOAuthAppsViewModel(), { wrapper });
    act(() => {
      result.current.handleRegenerateSecret("record");
    });
    await waitFor(() => expect(result.current.generatedSecret?.secret).toBe(marker));
    scope.isScopeReady = false;
    rerender();
    expect(result.current.generatedSecret).toBeNull();
    await act(async () => {
      result.current.handleRegenerateSecret("record");
    });
    expect(regenerateSecret).toHaveBeenCalledOnce();
    checkCaches();
  });

  it("never sends a rejected response to a toast or a mutation cache and avoids a duplicate rotation", async () => {
    regenerateSecret.mockRejectedValue(new Error(marker));
    const { wrapper, checkCaches } = setup();
    const { result } = renderHook(() => useOAuthAppDetailViewModel("record"), { wrapper });
    act(() => {
      result.current.regenerateSecret();
      result.current.regenerateSecret();
    });
    await waitFor(() => expect(failure).toHaveBeenCalledOnce());
    expect(regenerateSecret).toHaveBeenCalledOnce();
    expect(result.current.generatedSecret).toBeNull();
    checkCaches();
  });

  it("does not deliver a late public registration after unmount", async () => {
    let finish!: () => void;
    create.mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ id: "public", clientId: "app", clientSecret: null });
      }),
    );
    const { wrapper } = setup();
    const { result, unmount } = renderHook(() => useOAuthAppDetailViewModel(), { wrapper });
    act(() => {
      result.current.updateField("clientType", "public");
    });
    act(() => {
      result.current.save();
    });
    unmount();
    await act(async () => {
      finish();
    });
    expect(push).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
  });

  it("rejects an old confirmation after changing records and returning", () => {
    const { wrapper } = setup();
    const { result, rerender } = renderHook((id: string) => useOAuthAppDetailViewModel(id), {
      wrapper,
      initialProps: "first",
    });
    const oldConfirm = result.current.regenerateSecret;
    rerender("second");
    rerender("first");
    act(() => {
      oldConfirm();
    });
    expect(regenerateSecret).not.toHaveBeenCalled();
  });

  it("fences the reply even before the next React commit", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useOAuthAppsViewModel(), { wrapper });
    await act(async () => {
      result.current.handleRegenerateSecret("record");
      scope.epoch++;
    });
    expect(success).not.toHaveBeenCalled();
    expect(result.current.generatedSecret).toBeNull();
  });

  it("requires a usable secret for a confidential registration", async () => {
    create.mockResolvedValue({ id: "record", clientId: "app", clientSecret: null });
    const { wrapper } = setup();
    const { result } = renderHook(() => useOAuthAppDetailViewModel(), { wrapper });
    await act(async () => {
      result.current.save();
    });
    expect(failure).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(result.current.generatedSecret).toBeNull();
  });

  it("does not report a malformed rotation as a success", async () => {
    regenerateSecret.mockResolvedValue({ clientId: "app", newClientSecret: " " });
    const { wrapper } = setup();
    const { result } = renderHook(() => useOAuthAppsViewModel(), { wrapper });
    await act(async () => {
      result.current.handleRegenerateSecret("record");
    });
    expect(failure).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(result.current.generatedSecret).toBeNull();
  });
  it("does not navigate from a dismissed or stale creation result", async () => {
    const { wrapper } = setup();
    const { result, rerender } = renderHook(() => useOAuthAppDetailViewModel(), { wrapper });
    await act(async () => {
      result.current.save();
    });
    expect(result.current.generatedSecret?.id).toBe("record");
    const staleContinue = result.current.clearGeneratedSecret;
    scope.epoch++;
    rerender();
    act(() => {
      staleContinue();
    });
    expect(push).not.toHaveBeenCalled();
  });
});
