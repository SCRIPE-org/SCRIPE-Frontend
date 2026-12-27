/**
 * User Onboarding, Setup Email Status Badge, Cooldown vs Failure Toast & Locale Parity Tests
 */
import React from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SudoCancelledError } from "@core/store/useSudoStore";
import { User } from "../../domain/entities/User";
import { UserModel } from "../../data/models/UserModel";
import { UserMapper } from "../../data/mappers/UserMapper";
import { useUserFieldsConfig } from "../viewmodels/useUserFieldsConfig";
import { buildCreateUserSchema } from "../schemas/UserSchema";
import { en as userEn } from "../../../locales/users.en";
import { ar as userAr } from "../../../locales/users.ar";

const {
  mockUserRepo,
  mockRoleRepo,
  mockUserGroupRepo,
  mockSuccessToast,
  mockErrorToast,
  mockInfoToast,
} = vi.hoisted(() => ({
  mockUserRepo: {
    getAll: vi.fn(),
    getByTenantId: vi.fn(),
    getCurrentTenantUsers: vi.fn(),
    create: vi.fn(),
    createInCurrentTenant: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    resendSetupEmail: vi.fn(),
    resetPassword: vi.fn(),
    resetMfa: vi.fn(),
  },
  mockRoleRepo: {
    getAll: vi.fn(),
    getCurrentTenantRoles: vi.fn(),
  },
  mockUserGroupRepo: {
    getAll: vi.fn(),
    getCurrentTenantGroups: vi.fn(),
  },
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
  mockInfoToast: vi.fn(),
}));

vi.mock("@modules/identity/di", () => ({
  identityContainer: {
    userRepository: mockUserRepo,
    roleRepository: mockRoleRepo,
    userGroupRepository: mockUserGroupRepo,
  },
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params?.email ? `${key}:${String(params.email)}` : key,
    language: "en" as const,
    direction: "ltr" as const,
  }),
}));

vi.mock("@core/providers/service-provider", () => ({
  useServices: () => ({ authRepository: {} }),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-1",
  useOptionalTenantContext: () => ({
    currentTenantId: "tenant-1",
    isInTenantWorld: false,
  }),
  useTenantContext: () => ({
    currentTenantId: "tenant-1",
    isInTenantWorld: false,
  }),
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useOptionalNavigation: () => ({ refreshNavigation: vi.fn() }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    isPlatformSuperUser: true,
    hasPermission: () => true,
  }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ badgeStyle: "default", modalStyle: "centered", spacingSize: "default" }),
}));

vi.mock("@core/crud/components/generic-crud-view", () => ({
  GenericCrudView: ({
    config,
  }: {
    config: {
      columns: Array<{
        key: string;
        render?: (val: unknown, item: User, idx: number) => React.ReactNode;
      }>;
    };
  }) => {
    const statusCol = config.columns.find((c) => c.key === "isActive");
    const pendingUser = new User({
      id: "adm-pending",
      username: "pending.user",
      isActive: true,
      createdAt: "2026-01-01T00:00:00Z",
      isAccountActivated: false,
      mustChangePassword: false,
    });
    const mustChangeUser = new User({
      id: "adm-must-change",
      username: "mustchange.user",
      isActive: true,
      createdAt: "2026-01-01T00:00:00Z",
      isAccountActivated: true,
      mustChangePassword: true,
    });
    return (
      <div>
        <div data-testid="pending-status">{statusCol?.render?.(true, pendingUser, 0)}</div>
        <div data-testid="must-change-status">{statusCol?.render?.(true, mustChangeUser, 1)}</div>
      </div>
    );
  },
}));

vi.mock("../components/UserRoleDialogs", () => ({
  ResetPasswordDialog: () => null,
}));

vi.mock("../components/ResetUserMfaDialog", () => ({
  ResetUserMfaDialog: () => null,
}));

vi.mock("../components/ManageRolesDialog", () => ({
  ManageRolesDialog: () => null,
}));

vi.mock("../components/UserTransferDialog", () => ({
  UserTransferDialog: () => null,
}));

vi.mock("@modules/identity/core", () => ({
  AssignToGroupDialog: () => null,
}));

vi.mock("@core/hooks/use-auth-bridge", () => ({
  useCoreImpersonation: () => ({
    startImpersonation: vi.fn(),
    isImpersonationLoading: false,
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    toast: vi.fn(),
    success: mockSuccessToast,
    error: mockErrorToast,
    info: mockInfoToast,
    operationSuccess: vi.fn(),
    operationError: vi.fn(),
  }),
}));

import { useUsersViewModel } from "../viewmodels/useUsersViewModel";
import { useUserOperations } from "../viewmodels/useUserOperations";
import { UsersView } from "../views/UsersView";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("User onboarding setup email, status badges, resend error handling & locale parity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserRepo.getByTenantId.mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it("useUserFieldsConfig and buildCreateUserSchema enforce email-invitation-only user creation with zero local password fields", () => {
    const { createFields, editFields, createInitialValues } = useUserFieldsConfig(
      (k) => k,
      async () => [],
      async () => [],
    );

    expect(createFields.some((f) => f.name === "password")).toBe(false);
    expect(createFields.some((f) => f.name === "sendSetupEmail")).toBe(false);
    expect(createFields.some((f) => f.name === "mustChangePassword")).toBe(false);
    expect("password" in createInitialValues).toBe(false);
    expect("sendSetupEmail" in createInitialValues).toBe(false);
    expect("mustChangePassword" in createInitialValues).toBe(false);

    const createEmailField = createFields.find((f) => f.name === "email");
    const editEmailField = editFields.find((f) => f.name === "email");

    expect(createEmailField?.type).toBe("email");
    expect(editEmailField?.type).toBe("email");
    expect(createEmailField?.required).toBe(true);

    const schema = buildCreateUserSchema((k) => k);
    expect(schema.safeParse({ username: "ops_admin", email: "" }).success).toBe(false);
    expect(schema.safeParse({ username: "ops_admin", email: "ops@ahly.club" }).success).toBe(true);
  });

  it("UserMapper and User entity accurately track isAccountActivated, needsAccountSetup, and mustChangePassword", () => {
    const invitedModel = UserModel.fromJson({
      id: "11111111-1111-1111-1111-111111111111",
      username: "invited.user",
      email: "invited@ahly.com",
      isActive: true,
      createdAt: "2026-01-01T00:00:00Z",
      isAccountActivated: false,
      mustChangePassword: false,
    });

    const invitedEntity = UserMapper.toEntity(invitedModel);
    expect(invitedEntity.isAccountActivated).toBe(false);
    expect(invitedEntity.needsAccountSetup).toBe(true);

    const roundTripJson = UserMapper.toJsonFromEntity(invitedEntity);
    expect(roundTripJson.isAccountActivated).toBe(false);

    const activatedModel = UserModel.fromJson({
      id: "22222222-2222-2222-2222-222222222222",
      username: "active.user",
      isActive: true,
      createdAt: "2026-01-01T00:00:00Z",
      isAccountActivated: true,
      mustChangePassword: true,
    });

    const activatedEntity = UserMapper.toEntity(activatedModel);
    expect(activatedEntity.isAccountActivated).toBe(true);
    expect(activatedEntity.needsAccountSetup).toBe(false);
    expect(activatedEntity.mustChangePassword).toBe(true);
  });

  it("useUsersViewModel emits invitation-only Create User toast with target email", async () => {
    mockUserRepo.create.mockResolvedValue("enc-user-id-1");
    const wrapper = createWrapper();
    const { result } = renderHook(() => useUsersViewModel({ tenantId: "tenant-1" }), { wrapper });

    await act(async () => {
      await result.current.vm.createItem({
        username: "new_invited_admin",
        email: "new.user@scripe.io",
        roleIds: ["role-1"],
      });
    });

    // Toast is held back until confirmCreateSuccess (after custom fields)
    expect(mockSuccessToast).not.toHaveBeenCalled();

    act(() => {
      result.current.vm.confirmCreateSuccess();
    });

    expect(mockSuccessToast).toHaveBeenCalledWith({
      title: "user.created",
      description: "user.createdSetupEmailSentDesc:new.user@scripe.io",
    });
  });

  it("useUserOperations.handleResendSetupEmail distinguishes cooldown/rate-limit vs delivery failure vs Sudo cancel", async () => {
    const wrapper = createWrapper();
    const { result } = renderHook(
      () =>
        useUserOperations({
          tenantId: "tenant-1",
          queryKey: ["operational-users", "tenant-1"],
          refreshItems: vi.fn(),
        }),
      { wrapper },
    );

    // 1. Cooldown / Rate limit error
    const cooldownErr = Object.assign(
      new Error("Please wait 48 seconds before requesting another email."),
      { code: "RATE_LIMIT_EXCEEDED" },
    );
    mockUserRepo.resendSetupEmail.mockRejectedValueOnce(cooldownErr);

    await act(async () => {
      await expect(result.current.handleResendSetupEmail("adm-1")).rejects.toThrow(
        "Please wait 48 seconds",
      );
    });

    expect(mockErrorToast).toHaveBeenCalledWith({
      title: "user.setupEmailCooldownTitle",
      description: "Please wait 48 seconds before requesting another email.",
    });

    mockErrorToast.mockClear();

    // 2. Service unavailable / delivery failure
    const deliveryErr = Object.assign(
      new Error("Failed to dispatch account setup email. Please try again later."),
      { code: "SERVICE_UNAVAILABLE", status: 503 },
    );
    mockUserRepo.resendSetupEmail.mockRejectedValueOnce(deliveryErr);

    await act(async () => {
      await expect(result.current.handleResendSetupEmail("adm-1")).rejects.toThrow(
        "Failed to dispatch account setup email",
      );
    });

    expect(mockErrorToast).toHaveBeenCalledWith({
      title: "user.setupEmailFailedTitle",
      description: "Failed to dispatch account setup email. Please try again later.",
    });

    mockErrorToast.mockClear();

    // 3. Sudo cancellation -> info toast
    mockUserRepo.resendSetupEmail.mockRejectedValueOnce(new SudoCancelledError());
    await act(async () => {
      await expect(result.current.handleResendSetupEmail("adm-1")).rejects.toThrow(
        "Sudo verification was cancelled.",
      );
    });
    expect(mockInfoToast).toHaveBeenCalledWith({
      title: "profile.sudo.cancelledTitle",
      description: "profile.sudo.cancelledDescription",
    });
    expect(mockErrorToast).not.toHaveBeenCalled();
  });

  it("user.en.ts and user.ar.ts maintain full key parity, remove manual-setup keys, and contain zero raw '* Desc' placeholders", () => {
    expect(Object.keys(userEn.user).sort()).toEqual(Object.keys(userAr.user).sort());
    expect(Object.keys(userEn.user.validation).sort()).toEqual(
      Object.keys(userAr.user.validation).sort(),
    );
    expect("manualSetup" in userEn.user).toBe(false);
    expect("sendSetupEmail" in userEn.user).toBe(false);
    expect("createdManualSetupDesc" in userEn.user).toBe(false);
    expect(userEn.user.setupEmailResentDesc).not.toContain("Desc");
    expect(userEn.user.createdDesc).not.toContain("Desc");
    expect(userEn.user.updatedDesc).not.toContain("Desc");
    expect(userEn.user.deletedDesc).not.toContain("Desc");
    expect(userEn.user.transferredDesc).not.toContain("Desc");
    expect(userEn.user.protectionTransferredDesc).not.toContain("Desc");
    expect(userEn.user.role.assignedDesc).not.toContain("Desc");
    expect(userEn.user.role.removedDesc).not.toContain("Desc");
    expect(userEn.user.selectTenant).toBe("Select Tenant");
  });

  it("UsersView renders 'user.pendingSetup' badge for unactivated invited users and 'user.passwordChangeRequiredBadge' when mustChangePassword is true", () => {
    const Wrapper = createWrapper();
    render(
      <Wrapper>
        <UsersView />
      </Wrapper>,
    );

    expect(screen.getByTestId("pending-status")).toHaveTextContent("common.active");
    expect(screen.getByTestId("pending-status")).toHaveTextContent("user.pendingSetup");
    expect(screen.getByTestId("must-change-status")).toHaveTextContent("common.active");
    expect(screen.getByTestId("must-change-status")).toHaveTextContent(
      "user.passwordChangeRequiredBadge",
    );
  });
});
