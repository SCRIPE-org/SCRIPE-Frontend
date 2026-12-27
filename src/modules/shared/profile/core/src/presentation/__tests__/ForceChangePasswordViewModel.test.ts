import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, renderHook, act, waitFor } from "@testing-library/react";
import { recordRefreshSuccess } from "@core/auth/session-refresh-coordinator";
import { authBroadcast } from "@core/common/broadcast-auth";
import { ForceChangePasswordView } from "../views/ForceChangePasswordView";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { evaluatePasswordPolicy, type PasswordPolicyModel } from "@core/common/password-policy";
import { useSudoStore } from "@core/store/useSudoStore";
import { usePatOneTimeSecretStore } from "@core/store/usePatOneTimeSecretStore";
import { useForceChangePasswordViewModel } from "../viewmodels/useForceChangePasswordViewModel";

const mocks = vi.hoisted(() => ({
  principalType: "user" as "user" | "customer_account" | null,
  userId: "adm-1",
  tenantId: undefined as string | undefined,
  replace: vi.fn(),
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
  clearQueries: vi.fn(),
  operationSuccess: vi.fn(),
  toastSuccess: vi.fn(),
  operationError: vi.fn(),
  forceChangePassword: vi.fn(),
  refreshToken: vi.fn(),
  getCurrentPrincipal: vi.fn(),
  getPasswordPolicy: vi.fn(),
  authLogout: vi.fn(),
  setAuth: vi.fn(),
  setSubscriptionInfo: vi.fn(),
  setMustChangePassword: vi.fn(),
  setRequireMfaEnrollment: vi.fn(),
  setDefaultRedirectPath: vi.fn(),
  logout: vi.fn(),
  clearRouteData: vi.fn(),
  resetNavigation: vi.fn(),
}));

vi.mock("@core/ui/logo", () => ({ Logo: () => null }));
vi.mock("@core/ui/layout/common/theme-switcher", () => ({ NxThemeSwitcher: () => null }));
vi.mock("@core/ui/layout/common/language-switcher", () => ({ LanguageSwitcher: () => null }));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
  }),
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      refreshToken: mocks.refreshToken,
      getCurrentPrincipal: mocks.getCurrentPrincipal,
      getPasswordPolicy: mocks.getPasswordPolicy,
      logout: mocks.authLogout,
    },
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    operationSuccess: mocks.operationSuccess,
    operationError: mocks.operationError,
  }),
}));

vi.mock("@core/ui/sileo-toast", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/ui/sileo-toast")>();
  return { ...actual, toast: { ...actual.toast, success: mocks.toastSuccess } };
});

vi.mock("@modules/profile/di", () => ({
  container: {
    profileRepository: {
      forceChangePassword: (...args: unknown[]) => mocks.forceChangePassword(...args),
    },
  },
}));

vi.mock("@core/store/useAppStore", () => {
  const storeState = {
    get principalType() {
      return mocks.principalType;
    },
    user: {
      get id() {
        return mocks.userId;
      },
      get tenantId() {
        return mocks.tenantId;
      },
      username: "platform.user",
      email: "user@scripe.test",
      permissions: ["customer-accounts.view"],
      roles: ["SuperUser"],
    },
    defaultRedirectPath: "/overview",
    setAuth: mocks.setAuth,
    setSubscriptionInfo: mocks.setSubscriptionInfo,
    setMustChangePassword: mocks.setMustChangePassword,
    setRequireMfaEnrollment: mocks.setRequireMfaEnrollment,
    setDefaultRedirectPath: mocks.setDefaultRedirectPath,
    logout: mocks.logout,
  };
  return {
    useAppStore: Object.assign(
      (selector: (s: typeof storeState) => unknown) => selector(storeState),
      {
        getState: () => storeState,
      },
    ),
  };
});

vi.mock("@core/navigation/store/useNavigationStore", () => ({
  useNavigationStore: {
    getState: () => ({
      clearRouteData: mocks.clearRouteData,
      reset: mocks.resetNavigation,
    }),
  },
}));

const STRICT_POLICY: PasswordPolicyModel = {
  minLength: 12,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true,
  historyCount: 5,
  checkBreachedPasswords: true,
  expiryDays: null,
};

function createTestWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    client,
    wrapper: function Wrapper({ children }: { children: React.ReactNode }) {
      return React.createElement(QueryClientProvider, { client }, children);
    },
  };
}

describe("ForceChangePasswordViewModel (Dynamic PasswordPolicy & Session Rotation)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.principalType = "user";
    mocks.userId = "adm-1";
    mocks.tenantId = undefined;
    mocks.getPasswordPolicy.mockResolvedValue(STRICT_POLICY);
    mocks.forceChangePassword.mockResolvedValue({
      defaultRedirectPath: "/",
      subscriptionStatus: "Active",
      gracePhase: null,
      editionName: "Enterprise",
    });
    mocks.refreshToken.mockResolvedValue({
      kind: "ok",
      value: {
        user: {
          id: "adm-1",
          username: "platform.user",
          permissions: ["customer-accounts.view"],
          roles: ["SuperUser"],
        },
        defaultRedirectPath: "/",
        subscriptionStatus: "Active",
        gracePhase: null,
        editionName: "Enterprise",
      },
    });
    mocks.getCurrentPrincipal.mockResolvedValue({
      id: "adm-1",
      username: "platform.user",
      permissions: ["customer-accounts.view", "Profile.Manage"],
      roles: ["SuperUser"],
    });
    mocks.authLogout.mockResolvedValue(undefined);
  });

  it("evaluates candidate passwords dynamically against the loaded PasswordPolicyModel", () => {
    expect(evaluatePasswordPolicy("abc", STRICT_POLICY).allMet).toBe(false);
    expect(evaluatePasswordPolicy("Pass#2026", STRICT_POLICY).allMet).toBe(false);
    expect(evaluatePasswordPolicy("StrongP@ss1", STRICT_POLICY).allMet).toBe(false);
    expect(evaluatePasswordPolicy("StrongP@ss12", STRICT_POLICY).allMet).toBe(true);

    // Tenant disabling lowercase & special must not reject valid uppercase+digits passwords
    const relaxedPolicy: PasswordPolicyModel = {
      ...STRICT_POLICY,
      minLength: 8,
      requireLowercase: false,
      requireSpecial: false,
    };
    expect(evaluatePasswordPolicy("UPPER123", relaxedPolicy).allMet).toBe(true);
  });

  it("loads backend policy dynamically, rotates session without logout, clears mcp, and navigates to workspace", async () => {
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });

    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));

    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });

    expect(result.current.canSubmit).toBe(true);

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mocks.forceChangePassword).toHaveBeenCalledWith(
      {
        newPassword: "StrongPass#2026",
        confirmPassword: "StrongPass#2026",
      },
      "user",
    );
    expect(mocks.refreshToken).toHaveBeenCalledTimes(1);
    expect(mocks.getCurrentPrincipal).toHaveBeenCalledTimes(1);
    expect(mocks.setAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "adm-1",
        permissions: ["customer-accounts.view", "Profile.Manage"],
      }),
      ["customer-accounts.view", "Profile.Manage"],
      ["SuperUser"],
      false,
      "user",
    );
    expect(mocks.setMustChangePassword).toHaveBeenCalledWith(false);
    expect(mocks.clearRouteData).toHaveBeenCalledTimes(1);
    expect(mocks.resetNavigation).toHaveBeenCalledTimes(1);
    expect(mocks.logout).not.toHaveBeenCalled();
    expect(mocks.operationSuccess).toHaveBeenCalledWith("profile.security.passwordChanged");
    expect(mocks.replace).toHaveBeenCalledWith("/");
  });

  it("keeps the customer family through forced password rotation and mandatory MFA", async () => {
    mocks.principalType = "customer_account";
    mocks.refreshToken.mockResolvedValueOnce({ kind: "ok", value: { requireMfaEnrollment: true } });
    mocks.getCurrentPrincipal.mockResolvedValueOnce({
      id: "customer-id",
      permissions: [],
      roles: [],
    });
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });
    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));
    expect(mocks.getPasswordPolicy).toHaveBeenCalledWith(
      expect.objectContaining({ principalType: "customer_account" }),
    );
    act(() => {
      result.current.setNewPassword("CustomerPass#2026");
      result.current.setConfirmPassword("CustomerPass#2026");
    });
    await act(async () => {
      await result.current.handleSubmit();
    });
    expect(mocks.forceChangePassword).toHaveBeenCalledWith(expect.any(Object), "customer_account");
    expect(mocks.getCurrentPrincipal).toHaveBeenCalledWith("customer_account");
    expect(mocks.setAuth).toHaveBeenCalledWith(
      expect.objectContaining({ id: "customer-id" }),
      [],
      [],
      false,
      "customer_account",
    );
    expect(mocks.setRequireMfaEnrollment).toHaveBeenCalledWith(true);
    expect(mocks.replace).toHaveBeenCalledWith(expect.stringContaining("/account/security"));
  });

  it.each(["account", "tenant", "family", "new login"])(
    "discards unsent password fields on a change of %s",
    async (change) => {
      mocks.tenantId = "tenant-a";
      const { wrapper } = createTestWrapper();
      const view = render(React.createElement(ForceChangePasswordView), { wrapper });
      const field = (name: string) => view.getByTestId(name) as HTMLInputElement;
      const submit = () => view.getByTestId("force-change-submit") as HTMLButtonElement;
      const input = { target: { value: "StrongPass#2026" } };
      fireEvent.change(field("force-new-password"), input);
      fireEvent.change(field("force-confirm-password"), input);
      await waitFor(() => expect(submit().disabled).toBe(false));

      if (change === "account") mocks.userId = "other-account";
      if (change === "tenant") mocks.tenantId = "tenant-b";
      if (change === "family") mocks.principalType = "customer_account";
      if (change === "new login") {
        act(() => {
          expect(
            authBroadcast.reconcileSessionInstanceId("2.user", { invalidateActiveFlights: true }),
          ).toBe(true);
        });
      } else {
        view.rerender(React.createElement(ForceChangePasswordView));
      }

      expect(field("force-new-password").value).toBe("");
      expect(field("force-confirm-password").value).toBe("");
      expect(submit().disabled).toBe(true);
      fireEvent.click(submit());
      expect(mocks.forceChangePassword).not.toHaveBeenCalled();
    },
  );

  it("rejects the previous form's submit handler after a replacement login", async () => {
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });
    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));
    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });
    expect(result.current.canSubmit).toBe(true);
    const submit = result.current.handleSubmit;
    recordRefreshSuccess();
    await act(async () => submit());
    expect(mocks.forceChangePassword).not.toHaveBeenCalled();
  });

  it("ignores a late customer password response after switching accounts", async () => {
    mocks.principalType = "customer_account";
    mocks.forceChangePassword.mockImplementationOnce(async () => {
      mocks.principalType = "user";
      throw Object.assign(new Error("Session relay request failed (401)"), {
        status: 401,
        details: { errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED" },
      });
    });
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });
    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));
    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });
    await act(async () => result.current.handleSubmit());
    expect(mocks.forceChangePassword).toHaveBeenCalledTimes(1);
    expect(mocks.refreshToken).not.toHaveBeenCalled();
    expect(mocks.setAuth).not.toHaveBeenCalled();
    expect(mocks.logout).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("clears the forced password form and prompts sign-in when the change committed", async () => {
    mocks.forceChangePassword.mockRejectedValueOnce(
      Object.assign(new Error("Session relay request failed (401)"), {
        status: 401,
        details: { errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED" },
      }),
    );
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });

    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));
    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });
    await act(async () => result.current.handleSubmit());

    expect(mocks.forceChangePassword).toHaveBeenCalledTimes(1);
    expect(mocks.refreshToken).not.toHaveBeenCalled();
    expect(mocks.authLogout).not.toHaveBeenCalled();
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      "profile.security.passwordChangedSignInRequired",
    );
    expect(mocks.operationError).not.toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith("/login?logged_out=1");
    expect(result.current.newPassword).toBe("");
    expect(result.current.confirmPassword).toBe("");
    expect(result.current.canSubmit).toBe(false);
  });

  it("blocks submit without weak fallback when policy fails to load or passwords mismatch", async () => {
    mocks.getPasswordPolicy.mockRejectedValueOnce(new Error("Policy endpoint unavailable"));
    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });

    await waitFor(() => expect(result.current.policyError).toBe("Policy endpoint unavailable"));

    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });

    expect(result.current.canSubmit).toBe(false);

    await act(async () => {
      await result.current.handleSubmit();
    });
    expect(mocks.forceChangePassword).not.toHaveBeenCalled();
    expect(result.current.submitError).toBe("Policy endpoint unavailable");
  });

  it("allows explicit sign-out from the wrong-account recovery button and revokes server refresh cookie first", async () => {
    const callOrder: string[] = [];
    mocks.authLogout.mockImplementation(async () => {
      callOrder.push("authRepository.logout");
    });
    mocks.logout.mockImplementation(() => {
      callOrder.push("store.logout");
    });
    mocks.replace.mockImplementation(() => {
      callOrder.push("router.replace");
    });

    const { wrapper, client } = createTestWrapper();
    vi.spyOn(client, "clear").mockImplementation(() => {
      callOrder.push("queryClient.clear");
    });

    useSudoStore.getState().markVerified({
      sudoToken: "sudo-ephemeral-jwt",
      expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
      methodUsed: "passkey",
    });
    usePatOneTimeSecretStore.getState().setPendingReceipt({
      tokenId: "pat-1",
      tokenName: "CI",
      plainTextSecret: "scr_pat_secret",
      fingerprintOrPrefix: "scr_pat_",
      isRotated: false,
    });

    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(mocks.authLogout).toHaveBeenCalledTimes(1);
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(useSudoStore.getState().isActive).toBe(false);
    expect(usePatOneTimeSecretStore.getState().pendingReceipt).toBeNull();
    expect(mocks.replace).toHaveBeenCalledWith("/login?logged_out=1");
    expect(callOrder).toEqual([
      "authRepository.logout",
      "store.logout",
      "queryClient.clear",
      "router.replace",
    ]);
  });

  it("still clears local auth state and redirects to /login?logged_out=1 when authRepository.logout fails", async () => {
    mocks.authLogout.mockRejectedValueOnce(new Error("Network failure"));

    const { wrapper, client } = createTestWrapper();
    const clearSpy = vi.spyOn(client, "clear");
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });

    await act(async () => {
      await result.current.handleLogout();
    });

    expect(mocks.authLogout).toHaveBeenCalledTimes(1);
    expect(mocks.logout).toHaveBeenCalledTimes(1);
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/login?logged_out=1");
  });

  it("chains into /account/security?mfa_enroll=true when rotated session requires mandatory 2FA enrollment", async () => {
    mocks.refreshToken.mockResolvedValueOnce({
      kind: "ok",
      value: {
        user: {
          id: "adm-1",
          username: "platform.user",
          permissions: ["customer-accounts.view"],
          roles: ["SuperUser"],
        },
        defaultRedirectPath: "/",
        subscriptionStatus: "Active",
        gracePhase: null,
        editionName: "Enterprise",
        mustChangePassword: false,
        requireMfaEnrollment: true,
      },
    });

    const { wrapper } = createTestWrapper();
    const { result } = renderHook(() => useForceChangePasswordViewModel(), { wrapper });
    await waitFor(() => expect(result.current.policy).toEqual(STRICT_POLICY));

    act(() => {
      result.current.setNewPassword("StrongPass#2026");
      result.current.setConfirmPassword("StrongPass#2026");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mocks.setMustChangePassword).toHaveBeenCalledWith(false);
    expect(mocks.setRequireMfaEnrollment).toHaveBeenCalledWith(true);
    expect(mocks.replace).toHaveBeenCalledWith("/account/security?mfa_enroll=true");
  });
});
