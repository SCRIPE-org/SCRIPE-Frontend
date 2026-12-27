import { describe, expect, it } from "vitest";
import { ProfileMapper } from "../ProfileMapper";
import { mapAccountContext, mapDossierSlice } from "../SovereignAccountIdentityMapper";

describe("Profile neutral organization alias mapping", () => {
  it("maps organizationAffiliation and organizationMemberships ahead of legacy club fields", () => {
    const profile = ProfileMapper.toUserProfile({
      id: "adm-1",
      username: "user1",
      firstName: "Tariq",
      lastName: "Hassan",
      phoneNumber: "+966500000001",
      email: "tariq@example.com",
      isEmailVerified: true,
      userTypeName: "TenantUser",
      profileImageUrl: null,
      roles: [{ roleCode: "User", roleName: "User" }],
      permissions: [],
      isTwoFactorEnabled: false,
      backupCodesRemaining: null,
      isPasswordExpired: false,
      daysUntilPasswordExpiry: null,
      passwordLastChanged: null,
      organizationAffiliation: "North Academy Group",
      clubAffiliation: "Legacy Club Name",
      organizationMemberships: [
        { tenantId: "t-org-1", tenantName: "North Academy Group", isPrimary: true },
      ],
      clubMemberships: [{ tenantId: "t-legacy", clubName: "Legacy Club", isPrimary: false }],
    });

    expect(profile.clubAffiliation).toBe("North Academy Group");
    // Tenant memberships must never fabricate operational branches in availableAcademies
    expect(profile.availableAcademies).toEqual([]);

    const profileWithPrincipal = ProfileMapper.toUserProfile({
      id: "adm-1b",
      username: "user1b",
      firstName: "Tariq",
      lastName: "Hassan",
      phoneNumber: "+966500000001",
      email: "tariq@example.com",
      profileImageUrl: null,
      organizationMemberships: [
        { tenantId: "t-org-1", tenantName: "North Academy Group", isPrimary: true },
      ],
      principalContext: {
        principalKind: "TenantUser",
        isSuperUser: false,
        controlPlaneLabel: "North Academy Group",
        activeTenantId: "t-org-1",
        activeTenantName: "North Academy Group",
        activeBranchId: "br-maadi",
        activeBranchName: "Maadi Campus",
        isSolePrimaryOwner: false,
        hasStandingRootAuthority: false,
        availableBranches: [{ branchId: "br-maadi", branchName: "Maadi Campus", isCurrent: true }],
      },
    });
    expect(profileWithPrincipal.activeBranchId).toBe("br-maadi");
    expect(profileWithPrincipal.activeBranchName).toBe("Maadi Campus");
    expect(profileWithPrincipal.availableAcademies).toEqual([
      { id: "br-maadi", name: "Maadi Campus", isCurrent: true },
    ]);
  });

  it("maps Sovereign account context and dossier using organization aliases with legacy fallback", () => {
    const context = mapAccountContext({
      user: {
        id: "usr-2",
        username: "ops",
        organizationAffiliation: "Commercial Tenant Co",
      },
    });
    expect(context.userId).toBe("usr-2");
    expect(context.clubAffiliation).toBe("Commercial Tenant Co");

    const dossier = mapDossierSlice({
      userId: "usr-2",
      username: "ops",
      organizationAffiliation: "Commercial Tenant Co",
      organizationMemberships: [
        {
          tenantId: "t-2",
          tenantName: "Commercial Tenant Co",
          roleTitle: "Director",
          isPrimary: true,
        },
      ],
    });
    expect(dossier.clubAffiliation).toBe("Commercial Tenant Co");
    expect(dossier.clubMemberships).toHaveLength(1);
    expect(dossier.clubMemberships[0]).toMatchObject({
      tenantId: "t-2",
      clubName: "Commercial Tenant Co",
      isPrimary: true,
    });
  });
});

describe("account principal contracts", () => {
  it("does not infer an operational kind from an unrecognized account", () => {
    expect(mapAccountContext({ principalContext: { principalKind: "CustomerAccount" } }).principalContext).toBeUndefined();
  });

  it("does not interpret strings as grants", () => {
    const ctx = mapAccountContext({ principalContext: {
      principalKind: "TenantUser",
      isSuperUser: "false",
      isSolePrimaryOwner: "false",
      hasStandingRootAuthority: "false",
    } });
    expect(ctx.principalContext).toMatchObject({
      principalKind: "TenantUser",
      isSuperUser: false,
      isSolePrimaryOwner: false,
      hasStandingRootAuthority: false,
    });
  });
});
