import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { PermissionProvider } from "@core/providers/permission-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";

const mockCoreLogout = vi.fn();
const mockPush = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-auth-bridge", () => ({
  useCoreLogout: () => ({
    logout: mockCoreLogout,
    handleLogout: vi.fn(),
    isLoading: false,
  }),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: () => null,
}));

vi.mock("@core/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr data-testid="profile-menu-separator" />,
  DropdownMenuItem: ({
    children,
    onClick,
    onSelect,
    "data-testid": testId,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    onSelect?: () => void;
    "data-testid"?: string;
  }) => (
    <button
      type="button"
      role="menuitem"
      data-testid={testId}
      onClick={() => {
        onSelect?.();
        onClick?.();
      }}
    >
      {children}
    </button>
  ),
}));

import { UserProfileDropdown } from "../user-profile-dropdown";

describe("UserProfileDropdown (FE-039 decoupled logout bridge & PBAC cleanup)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCoreLogout.mockResolvedValue(undefined);
    useAppStore.setState({
      user: {
        id: "user-1",
        username: "seif.user",
        firstName: "Seif",
        lastName: "Moustafa",
        phoneNumber: "+201000000000",
        userTypeName: "SuperUser",
        email: "seif@scripe.test",
        fullName: "Seif Moustafa",
        displayName: "Seif Moustafa",
        tenantId: "tenant-1",
        principalType: "user",
        isOperationalUser: true,
      },
      permissions: [],
      roles: [],
      isAuthenticated: true,
    });
  });

  it("renders SessionProfile profile identity, personal self-service rows without PermissionProvider, hides System/Tenant Settings, and delegates sign-out", () => {
    render(<UserProfileDropdown showName={true} />);

    expect(screen.getAllByText("Seif Moustafa").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("menuitem", { name: "nav.myProfile" }));
    expect(mockPush).toHaveBeenCalledWith("/account/dossier");

    fireEvent.click(screen.getByRole("menuitem", { name: "nav.preferences" }));
    expect(mockPush).toHaveBeenCalledWith("/account/preferences");

    fireEvent.click(screen.getByRole("menuitem", { name: "nav.security" }));
    expect(mockPush).toHaveBeenCalledWith("/account/security");

    // Outside PermissionProvider -> degrades safely and keeps /settings hidden
    expect(screen.queryByRole("menuitem", { name: "nav.systemTenantSettings" })).toBeNull();
    expect(screen.getAllByTestId("profile-menu-separator")).toHaveLength(2);

    const logoutItem = screen.getByRole("menuitem", { name: /nav\.logout/i });
    fireEvent.click(logoutItem);

    expect(mockCoreLogout).toHaveBeenCalledTimes(1);
  });

  it("shows separated System / Tenant Settings row ONLY with tenant_settings.view or system_settings.view", () => {
    useAppStore.setState({ permissions: ["users.view"] });
    const { rerender } = render(
      <PermissionProvider>
        <UserProfileDropdown showName={true} />
      </PermissionProvider>,
    );
    expect(screen.queryByRole("menuitem", { name: "nav.systemTenantSettings" })).toBeNull();

    useAppStore.setState({ permissions: [SYSTEM_PERMISSIONS.TENANT_SETTINGS_VIEW] });
    rerender(
      <PermissionProvider>
        <UserProfileDropdown showName={true} />
      </PermissionProvider>,
    );
    const tenantSettingsBtn = screen.getByRole("menuitem", { name: "nav.systemTenantSettings" });
    expect(tenantSettingsBtn).toBeInTheDocument();
    expect(screen.getAllByTestId("profile-menu-separator")).toHaveLength(3);
    fireEvent.click(tenantSettingsBtn);
    expect(mockPush).toHaveBeenCalledWith("/settings");

    mockPush.mockClear();
    useAppStore.setState({ permissions: [SYSTEM_PERMISSIONS.SYSTEM_SETTINGS_VIEW] });
    rerender(
      <PermissionProvider>
        <UserProfileDropdown showName={true} />
      </PermissionProvider>,
    );
    const systemSettingsBtn = screen.getByRole("menuitem", { name: "nav.systemTenantSettings" });
    fireEvent.click(systemSettingsBtn);
    expect(mockPush).toHaveBeenCalledWith("/settings");
  });
});
