import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";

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
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuItem: ({
    children,
    onClick,
    onSelect,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    onSelect?: () => void;
  }) => (
    <button
      type="button"
      role="menuitem"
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

describe("UserProfileDropdown (FE-039 decoupled logout bridge)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCoreLogout.mockResolvedValue(undefined);
    useAppStore.setState({
      user: {
        id: "admin-1",
        username: "seif.admin",
        firstName: "Seif",
        lastName: "Moustafa",
        phoneNumber: "+201000000000",
        adminTypeName: "SuperAdmin",
        email: "seif@scripe.test",
        fullName: "Seif Moustafa",
        displayName: "Seif Moustafa",
        isAdmin: true,
      },
      isAuthenticated: true,
    });
  });

  it("renders CoreAuthUser profile identity and delegates sign-out to @core/hooks/use-auth-bridge", () => {
    render(<UserProfileDropdown showName={true} />);

    expect(screen.getAllByText("Seif Moustafa").length).toBeGreaterThan(0);

    const logoutItem = screen.getByRole("menuitem", { name: /nav\.logout/i });
    fireEvent.click(logoutItem);

    expect(mockCoreLogout).toHaveBeenCalledTimes(1);
  });
});
