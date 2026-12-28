import { renderHook, act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetSessionRefreshCoordinator } from "@core/auth/session-refresh-coordinator";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { useFinalizeViewModel } from "./useFinalizeViewModel";
import { useSignupProvisioning } from "./hooks/useSignupProvisioning";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";
import { INITIAL_WIZARD_DATA } from "../../domain/constants/signupConstants";

const mocks = vi.hoisted(() => ({
  clearPersistedWizardState: vi.fn(),
  clearPersistedSignupCheckoutSessionId: vi.fn(),
  getStatus: vi.fn(),
  completeSession: vi.fn(),
  getCurrentPrincipal: vi.fn(),
  replace: vi.fn(),
  invalidateQueries: vi.fn(),
  register: vi.fn(),
  clear: vi.fn(),
}));
vi.mock("@core/routing/navigation", () => ({
  useRouter: () => mocks,
  useSearchParams: () => new URLSearchParams("ref=test"),
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (s: string) => s }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => mocks }));
vi.mock("@modules/auth/di", () => ({
  authContainer: { signupRepository: mocks, authRepository: mocks },
}));

const owner = new SessionPrincipal({
  id: "owner",
  principalType: "user",
  tenantId: "org",
  username: "one",
  firstName: "One",
  lastName: "Test",
  phoneNumber: "",
  userTypeName: "",
  permissions: [],
});
function freeSignup() {
  return renderHook(() =>
    useSignupProvisioning({
      repository: mocks as never,
      wizardData: { ...INITIAL_WIZARD_DATA, email: "test@example.invalid" },
      selectedPlan: null,
      language: "en",
      setStep: vi.fn(),
      setError: vi.fn(),
      setIsLoading: vi.fn(),
      setProvisioningStep: vi.fn(),
    }),
  );
}
describe("operational owner completion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getStatus.mockResolvedValue({ status: "active" });
    mocks.completeSession.mockResolvedValue({
      accessToken: "issued",
      user: null,
      requireMfaEnrollment: true,
    });
    mocks.getCurrentPrincipal.mockResolvedValue(owner);
  });
  afterEach(() => {
    vi.mocked(localStorage.setItem).mockReset();
    vi.useRealTimers();
    useAppStore.getState().logout();
    secureTokenService.clearTokens();
    resetSessionRefreshCoordinator();
  });
  it.each(["unmount", "replacement"])(
    "does not consume a delayed checkout after %s",
    async (reason) => {
      const status = Promise.withResolvers<{ status: string }>();
      mocks.getStatus.mockReturnValue(status.promise);
      const view = renderHook(() => useFinalizeViewModel());
      expect(mocks.getStatus).toHaveBeenCalledTimes(1);
      if (reason === "unmount") view.unmount();
      else resetSessionRefreshCoordinator();
      await act(async () => {
        status.resolve({ status: "active" });
        await status.promise;
      });
      expect(mocks.completeSession).not.toHaveBeenCalled();
      expect(mocks.getCurrentPrincipal).not.toHaveBeenCalled();
      view.unmount();
    },
  );
  it("binds the verified owner and keeps enrollment mandatory before redirect", async () => {
    const view = renderHook(() => useFinalizeViewModel());
    await waitFor(() => expect(view.result.current.phase).toBe("success"));
    expect(mocks.getCurrentPrincipal).toHaveBeenCalledWith("user", "issued");
    expect(useAppStore.getState()).toMatchObject({
      principalType: "user",
      requireMfaEnrollment: true,
      user: { id: "owner" },
    });
    expect(mocks.invalidateQueries).not.toHaveBeenCalled();
    view.unmount();
  });
  it.each(["free", "checkout"])(
    "keeps %s enrollment and navigates once under storage quota",
    async (flow) => {
      vi.useFakeTimers();
      const active = {
        mode: "active",
        accessToken: "issued",
        user: null,
        tenantCode: "org",
        redirectUrl: "/workspace",
        requireMfaEnrollment: true,
      };
      mocks.completeSession.mockResolvedValue(active);
      mocks.register.mockResolvedValue(active);
      vi.mocked(localStorage.setItem).mockImplementation((key) => {
        if (key === STORAGE_KEYS.APP_STORE) throw new DOMException("quota", "QuotaExceededError");
      });
      const published: unknown[] = [];
      const unsubscribe = useAppStore.subscribe((state) => {
        if (state.isAuthenticated) published.push(state);
      });
      const view = flow === "free" ? freeSignup() : renderHook(() => useFinalizeViewModel());
      try {
        await act(async () => {
          const model = view.result.current;
          const pending = "startProvisioning" in model ? model.startProvisioning() : undefined;
          await vi.advanceTimersByTimeAsync(3500);
          await pending;
        });
        expect(published).toMatchObject([
          {
            user: owner,
            tenantCode: "org",
            requireMfaEnrollment: true,
            defaultRedirectPath: "/workspace",
          },
        ]);
        expect(flow === "free" ? mocks.register : mocks.completeSession).toHaveBeenCalledTimes(1);
        expect(mocks.replace).toHaveBeenCalledTimes(1);
        expect(mocks.replace).toHaveBeenCalledWith("/account/security?mfa_enroll=true");
        expect(mocks.invalidateQueries).not.toHaveBeenCalled();
      } finally {
        unsubscribe();
        view.unmount();
      }
    },
  );
  it("returns to login on missing profile without repeating a completed signup", async () => {
    mocks.getCurrentPrincipal.mockRejectedValue(new Error("unavailable"));
    const view = renderHook(() => useFinalizeViewModel());
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.completeSession).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().isAuthenticated).toBe(false);
    view.unmount();
  });
  it("does not register after a replacement login during the free signup delay", async () => {
    vi.useFakeTimers();
    const view = freeSignup();
    await act(async () => {
      const pending = view.result.current.startProvisioning();
      resetSessionRefreshCoordinator();
      await vi.advanceTimersByTimeAsync(410);
      await pending;
    });
    expect(mocks.register).not.toHaveBeenCalled();
    view.unmount();
  });
});
