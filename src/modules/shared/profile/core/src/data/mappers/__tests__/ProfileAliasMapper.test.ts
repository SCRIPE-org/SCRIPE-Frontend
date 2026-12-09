import { describe, expect, it } from "vitest";
import { ProfileMapper } from "../ProfileMapper";
import { mapAccountContext, mapDossierSlice } from "../SovereignAccountIdentityMapper";

describe("Profile neutral organization alias mapping", () => {
  it("maps organizationAffiliation and organizationMemberships ahead of legacy club fields", () => {
    const profile = ProfileMapper.toAdminProfile({
      id: "adm-1",
      username: "admin1",
      firstName: "Tariq",
      lastName: "Hassan",
      phoneNumber: "+966500000001",
      email: "tariq@example.com",
      isEmailVerified: true,
      adminTypeName: "TenantAdmin",
      profileImageUrl: null,
      roles: [{ roleCode: "Admin", roleName: "Admin" }],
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
    expect(profile.availableAcademies).toEqual([
      { id: "t-org-1", name: "North Academy Group", isCurrent: true },
    ]);
  });

  it("maps Sovereign account context and dossier using organization aliases with legacy fallback", () => {
    const context = mapAccountContext({
      admin: {
        id: "adm-2",
        username: "ops",
        organizationAffiliation: "Commercial Tenant Co",
      },
    });
    expect(context.clubAffiliation).toBe("Commercial Tenant Co");

    const dossier = mapDossierSlice({
      id: "adm-2",
      username: "ops",
      organizationAffiliation: "Commercial Tenant Co",
      organizationMemberships: [
        { tenantId: "t-2", tenantName: "Commercial Tenant Co", roleTitle: "Director", isPrimary: true },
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
