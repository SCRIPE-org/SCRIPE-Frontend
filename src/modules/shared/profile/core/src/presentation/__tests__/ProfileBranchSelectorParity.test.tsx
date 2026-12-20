import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { ProfileRailLayout } from "../components/ProfileRailLayout";
import { dossierKeys, useProfileDossierViewModel } from "../viewmodels/useProfileDossierViewModel";
import { sovereignAccountKeys } from "../utils/sovereignAccountKeys";
import type { AdminProfile } from "../../domain/entities/AdminProfile";
import type { AccountPrincipalContext } from "../../domain/entities/SovereignAccountEntities";

const { mockGetProfile, mockUpdateProfile, mockToastError, mockToastWarning } = vi.hoisted(() => ({
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn(),
  mockToastError: vi.fn(),
  mockToastWarning: vi.fn(),
}));

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/account/dossier",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

vi.mock("@core/ui/sileo-toast", () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    warning: (...args: unknown[]) => mockToastWarning(...args),
    success: vi.fn(),
  },
}));

vi.mock("@modules/profile/di", () => ({
  container: {
    profileRepository: {
      getProfile: (...args: unknown[]) => mockGetProfile(...args),
      updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
      uploadAvatar: vi.fn(),
      removeAvatar: vi.fn(),
    },
  },
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, Wrapper };
}

describe("ORG-NART-14 & OSEC-15 Account real-branch parity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAppStore.setState({
      user: {
        id: "adm-1",
        username: "branch.admin",
        email: "ops@ahly.test",
        firstName: "Omar",
        lastName: "Nabil",
        tenantId: "tenant-a",
        roles: ["ADMIN"],
        permissions: [],
      } as unknown as ReturnType<typeof useAppStore.getState>["user"],
      tenantCode: "ahly",
      requireMfaEnrollment: false,
    });
  });

  it("hides branch selector when principalContext has empty availableBranches even if legacy profile.availableAcademies is non-empty", () => {
    const profileWithStaleAcademies = {
      id: "adm-1",
      username: "branch.admin",
      firstName: "Omar",
      lastName: "Nabil",
      availableAcademies: [
        { id: "stale-club-id", name: "Tenant Conflated As Branch", isCurrent: true },
      ],
    } as unknown as AdminProfile;

    const emptyBranchesPrincipal: AccountPrincipalContext = {
      principalKind: "TenantUser",
      isSuperAdmin: false,
      controlPlaneLabel: "Al-Ahly Sporting Club",
      activeTenantId: "tenant-a",
      activeTenantName: "Al-Ahly Sporting Club",
      activeBranchId: null,
      activeBranchName: null,
      isSolePrimaryOwner: false,
      hasStandingRootAuthority: false,
      availableBranches: [],
    };

    render(
      <ProfileRailLayout
        profile={profileWithStaleAcademies}
        principalContext={emptyBranchesPrincipal}
        onSwitchAcademy={vi.fn()}
      >
        <div>Body</div>
      </ProfileRailLayout>,
    );

    expect(
      screen.queryByRole("combobox", { name: "profile.rail.activeCampus" }),
    ).not.toBeInTheDocument();
  });

  it("submits validated activeBranchId, scopes profile query keys per tenant, and refuses/rolls back unauthorized switches", async () => {
    const baseProfile = {
      id: "adm-1",
      username: "branch.admin",
      firstName: "Omar",
      lastName: "Nabil",
      phoneNumber: "+201000000001",
      email: "ops@ahly.test",
      isAvailableForOperations: true,
      activeBranchId: "enc-branch-1",
      activeBranchName: "Maadi Campus",
      rowVersion: "rv-1",
      availableAcademies: [
        { id: "enc-branch-1", name: "Maadi Campus", isCurrent: true },
        { id: "enc-branch-2", name: "Zamalek HQ", isCurrent: false },
      ],
      principalContext: {
        principalKind: "TenantUser",
        isSuperAdmin: false,
        controlPlaneLabel: "Al-Ahly Sporting Club",
        activeTenantId: "tenant-a",
        activeTenantName: "Al-Ahly Sporting Club",
        activeBranchId: "enc-branch-1",
        activeBranchName: "Maadi Campus",
        isSolePrimaryOwner: false,
        hasStandingRootAuthority: false,
        availableBranches: [
          { branchId: "enc-branch-1", branchName: "Maadi Campus", isCurrent: true },
          { branchId: "enc-branch-2", branchName: "Zamalek HQ", isCurrent: false },
        ],
      },
    } as unknown as AdminProfile;

    mockGetProfile.mockResolvedValue(baseProfile);
    mockUpdateProfile.mockResolvedValueOnce({
      ...baseProfile,
      activeBranchId: "enc-branch-2",
      activeBranchName: "Zamalek HQ",
      rowVersion: "rv-2",
      principalContext: {
        ...baseProfile.principalContext!,
        activeBranchId: "enc-branch-2",
        activeBranchName: "Zamalek HQ",
        availableBranches: [
          { branchId: "enc-branch-1", branchName: "Maadi Campus", isCurrent: false },
          { branchId: "enc-branch-2", branchName: "Zamalek HQ", isCurrent: true },
        ],
      },
    });

    const { client, Wrapper } = createWrapper();
    const { result } = renderHook(() => useProfileDossierViewModel(), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.selectedAcademyId).toBe("enc-branch-1"));
    expect(client.getQueryData(dossierKeys.profile("tenant-a"))).toBeDefined();
    expect(client.getQueryData(dossierKeys.profile("tenant-b"))).toBeUndefined();

    // Tampered branch ID outside availableBranches must be rejected client-side without calling backend
    act(() => {
      result.current.switchAcademy("enc-foreign-branch");
    });
    expect(mockUpdateProfile).not.toHaveBeenCalled();
    expect(result.current.selectedAcademyId).toBe("enc-branch-1");

    // Authorized branch switch sends activeBranchId + activeBranchName
    act(() => {
      result.current.switchAcademy("enc-branch-2");
    });
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledTimes(1));
    expect(mockUpdateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        activeBranchId: "enc-branch-2",
        activeBranchName: "Zamalek HQ",
      }),
    );

    // Next attempt rejected by backend 403 -> must rollback UI selection + cached profile & context and surface error toast
    client.setQueryData(sovereignAccountKeys.context("tenant-a"), {
      adminId: "adm-1",
      activeBranchName: "Zamalek HQ",
      principalContext: {
        principalKind: "TenantUser",
        isSuperAdmin: false,
        controlPlaneLabel: "Al-Ahly Sporting Club",
        activeBranchId: "enc-branch-2",
        activeBranchName: "Zamalek HQ",
        isSolePrimaryOwner: false,
        hasStandingRootAuthority: false,
        availableBranches: [
          { branchId: "enc-branch-1", branchName: "Maadi Campus", isCurrent: false },
          { branchId: "enc-branch-2", branchName: "Zamalek HQ", isCurrent: true },
        ],
      },
    });
    mockUpdateProfile.mockRejectedValueOnce({
      status: 403,
      message: "You do not have operational scope access to the selected branch.",
    });

    act(() => {
      result.current.switchAcademy("enc-branch-1");
    });

    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.selectedAcademyId).toBe("enc-branch-2"));
    const rolledBackProfile = client.getQueryData<AdminProfile>(dossierKeys.profile("tenant-a"));
    expect(rolledBackProfile?.activeBranchName).toBe("Zamalek HQ");
  });
});
