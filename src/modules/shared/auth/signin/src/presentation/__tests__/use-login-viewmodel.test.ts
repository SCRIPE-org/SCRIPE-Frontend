import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useLoginViewModel } from "../viewmodels/use-login-viewmodel";

let mockRedirectQuery: string | null = null;
let mockEmailQuery: string | null = null;
let mockResetQuery: string | null = null;
let mockTenantQuery: string | null = null;

// Mocks
const {
  mockLoginMutateAsync,
  mockRouterReplace,
  mockOperationSuccess,
  mockOperationError,
  mockRefreshNavigation,
  mockVerify2FA,
  mockAppState,
  mockUseAppStore,
} = vi.hoisted(() => {
  const mockLoginMutateAsync = vi.fn();
  const mockRouterReplace = vi.fn();
  const mockSetAuth = vi.fn();
  const mockOperationSuccess = vi.fn();
  const mockOperationError = vi.fn();
  const mockRefreshNavigation = vi.fn();
  const mockVerify2FA = vi.fn();
  const mockAppState = {
    isAuthenticated: false,
    _hasHydrated: true,
    defaultRedirectPath: "/",
    mustChangePassword: false,
    subscriptionStatus: "Active" as string | null,
    setAuth: mockSetAuth,
  };
  const mockUseAppStore = Object.assign(
    (selector: (state: typeof mockAppState) => unknown) => selector(mockAppState),
    {
      getState: () => mockAppState,
    },
  );

  return {
    mockLoginMutateAsync,
    mockRouterReplace,
    mockOperationSuccess,
    mockOperationError,
    mockRefreshNavigation,
    mockVerify2FA,
    mockAppState,
    mockUseAppStore,
  };
});

// Mock dependencies
vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    replace: mockRouterReplace,
    push: vi.fn(),
  }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === "redirect") return mockRedirectQuery;
      if (key === "email") return mockEmailQuery;
      if (key === "reset") return mockResetQuery;
      if (key === "_tenant") return mockTenantQuery;
      return null;
    },
  }),
}));

vi.mock("@modules/auth/core/src/presentation/viewmodels/useAuthLogin", () => ({
  useAuthLogin: () => ({
    mutateAsync: mockLoginMutateAsync,
    isPending: false,
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: mockUseAppStore,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({
    authRepository: {
      verify2FA: mockVerify2FA,
    },
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    operationSuccess: mockOperationSuccess,
    operationError: mockOperationError,
  }),
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useNavigation: () => ({
    refreshNavigation: mockRefreshNavigation,
  }),
}));

vi.mock("@tanstack/react-query", () => {
  class MockQueryClient {
    invalidateQueries = vi.fn();
    defaultOptions = {};
  }
  return {
    QueryClient: MockQueryClient,
    useQueryClient: () => ({
      invalidateQueries: vi.fn(),
    }),
  };
});

vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: {
    hasToken: () => false,
    getAccessToken: () => null,
    clearTokens: vi.fn(),
  },
}));

vi.mock("@/core/common/logger", () => ({
  appLogger: {
    auth: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

describe("useLoginViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedirectQuery = null;
    mockEmailQuery = null;
    mockResetQuery = null;
    mockTenantQuery = null;
    mockAppState.isAuthenticated = false;
    mockAppState.mustChangePassword = false;
    mockAppState.subscriptionStatus = "Active";
    mockAppState.defaultRedirectPath = "/";
  });

  it("should initialize with default state", () => {
    const { result } = renderHook(() => useLoginViewModel());

    expect(result.current.formData).toEqual({ identifier: "", password: "", staySignedIn: false });
    expect(result.current.error).toBe("");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.loginStep).toBe("credentials");
  });

  it("should update form fields", () => {
    const { result } = renderHook(() => useLoginViewModel());

    act(() => {
      result.current.updateField("identifier", "testuser");
      result.current.updateField("password", "password123");
    });

    expect(result.current.formData.identifier).toBe("testuser");
    expect(result.current.formData.password).toBe("password123");
  });

  it("should validate form before submission", async () => {
    const { result } = renderHook(() => useLoginViewModel());

    // Empty form
    await act(async () => {
      await result.current.handleLogin();
    });

    expect(result.current.error).toBeTruthy(); // Should have validation error
    expect(mockLoginMutateAsync).not.toHaveBeenCalled();
  });

  it("should call login mutation on valid submission", async () => {
    const { result } = renderHook(() => useLoginViewModel());

    // Fill form
    act(() => {
      result.current.updateField("identifier", "testuser");
      result.current.updateField("password", "password123");
    });

    // Mock successful login
    mockLoginMutateAsync.mockResolvedValueOnce({});

    await act(async () => {
      await result.current.handleLogin();
    });

    expect(mockLoginMutateAsync).toHaveBeenCalledWith({
      identifier: "testuser",
      password: "password123",
      staySignedIn: false,
      tenantCode: undefined,
      tenantId: undefined,
    });

    // Should trigger redirect behavior
    await waitFor(() => {
      expect(result.current.isRedirecting).toBe(true);
    });

    // Router replace is called inside setTimeout -> routes through "/" so
    // app/(modules)/HomePage.tsx performs single-pass bootstrap and Tier 1–5 landing resolution.
    await new Promise((r) => setTimeout(r, 150));
    expect(mockRouterReplace).toHaveBeenCalledWith("/");
  });

  it("enforces Tier 0 gates and preserves safe ?redirect= query targets cleanly", async () => {
    mockRedirectQuery = "/crm/leads?status=open";
    mockAppState.mustChangePassword = false;
    mockAppState.subscriptionStatus = "Active";
    mockLoginMutateAsync.mockResolvedValue({});

    const { result, unmount } = renderHook(() => useLoginViewModel());
    act(() => {
      result.current.updateField("identifier", "testuser");
      result.current.updateField("password", "password123");
    });

    await act(async () => {
      await result.current.handleLogin();
    });
    await new Promise((r) => setTimeout(r, 150));
    expect(mockRouterReplace).toHaveBeenCalledWith(
      `/?redirect=${encodeURIComponent("/crm/leads?status=open")}`,
    );
    unmount();

    mockRouterReplace.mockClear();
    mockAppState.subscriptionStatus = "PendingPayment";
    const pendingHook = renderHook(() => useLoginViewModel());
    act(() => {
      pendingHook.result.current.updateField("identifier", "testuser");
      pendingHook.result.current.updateField("password", "password123");
    });
    await act(async () => {
      await pendingHook.result.current.handleLogin();
    });
    await new Promise((r) => setTimeout(r, 150));
    expect(mockRouterReplace).toHaveBeenCalledWith("/activate-workspace");
    pendingHook.unmount();

    mockRouterReplace.mockClear();
    mockAppState.mustChangePassword = true;
    const mcpHook = renderHook(() => useLoginViewModel());
    act(() => {
      mcpHook.result.current.updateField("identifier", "testuser");
      mcpHook.result.current.updateField("password", "password123");
    });
    await act(async () => {
      await mcpHook.result.current.handleLogin();
    });
    await new Promise((r) => setTimeout(r, 150));
    expect(mockRouterReplace).toHaveBeenCalledWith("/change-password");
    mcpHook.unmount();
  });

  it("should handle login failure", async () => {
    const { result } = renderHook(() => useLoginViewModel());

    act(() => {
      result.current.updateField("identifier", "testuser");
      result.current.updateField("password", "password123");
    });

    // Mock failure
    mockLoginMutateAsync.mockRejectedValueOnce(new Error("Invalid credentials"));

    await act(async () => {
      await result.current.handleLogin();
    });

    expect(result.current.error).toBe("Invalid credentials");
    expect(result.current.isRedirecting).toBe(false);
  });

  it("prefills ?email=, exposes ?reset=success banner flag, and preserves context on forgotPasswordHref", () => {
    mockEmailQuery = "admin@ahly.club";
    mockResetQuery = "success";
    mockTenantQuery = "ahly";
    mockRedirectQuery = "/crm/leads";

    const { result } = renderHook(() => useLoginViewModel());

    expect(result.current.formData.identifier).toBe("admin@ahly.club");
    expect(result.current.isPasswordResetSuccess).toBe(true);
    expect(result.current.forgotPasswordHref).toBe(
      "/forgot-password?email=admin%40ahly.club&_tenant=AHLY&redirect=%2Fcrm%2Fleads",
    );

    act(() => {
      result.current.updateField("identifier", "coach@ahly.club");
    });

    expect(result.current.forgotPasswordHref).toBe(
      "/forgot-password?email=coach%40ahly.club&_tenant=AHLY&redirect=%2Fcrm%2Fleads",
    );
  });
});
