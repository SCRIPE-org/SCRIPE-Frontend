import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { UserProfileDropdown } from "../user-profile-dropdown";

const mockLogout = vi.fn().mockResolvedValue(undefined);
const mockPush = vi.fn();
let mockShowAvatar = true;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { user: unknown }) => unknown) =>
    selector({
      user: {
        firstName: "Seif",
        lastName: "Moustafa",
        username: "smoustafa",
        email: "seif@scripe.io",
        adminTypeName: "SuperAdmin",
        profileImageUrl: null,
      },
    }),
}));

vi.mock("@modules/auth/core/src/presentation/viewmodels/useAuthLogout", () => ({
  useAuthLogout: () => ({ logout: mockLogout }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    showUserAvatar: mockShowAvatar,
    avatarStyle: "rounded",
  }),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: () => null,
}));

describe("UserProfileDropdown availability and Logout reliability", () => {
  beforeEach(() => {
    mockShowAvatar = true;
    mockLogout.mockClear();
    mockPush.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps menu and Logout accessible when showUserAvatar is false and isolates email BiDi", async () => {
    mockShowAvatar = false;

    render(<UserProfileDropdown showName={false} />);

    const trigger = screen.getByRole("button", { name: "Seif Moustafa" });
    expect(trigger).toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: "Enter", code: "Enter" });

    const emailNode = await screen.findByText("seif@scripe.io");
    expect(emailNode.tagName).toBe("BDI");
    expect(emailNode).toHaveAttribute("dir", "ltr");

    const logoutItem = screen.getByRole("menuitem", { name: "nav.logout" });
    fireEvent.click(logoutItem);

    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
  });
});
