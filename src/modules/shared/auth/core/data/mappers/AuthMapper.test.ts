import { describe, it, expect } from "vitest";
import { AuthMapper } from "./AuthMapper";
import { SessionPrincipal } from "../../domain/entities/SessionPrincipal";
import { LoginResponseModel, type UserProfileJson } from "../models/AuthModel";
import { Verify2FAResponseModel } from "../models/TwoFactorModels";

describe("AuthMapper", () => {
  const samplePrincipalJson: UserProfileJson = {
    id: "user-guid-001",
    username: "ahly.user",
    firstName: "Amr",
    lastName: "Farouk",
    phoneNumber: "+201000000000",
    email: "user@ahly.eg",
    profileImageUrl: "https://cdn.scripe.org/avatar.png",
    isActive: true,
    lastLoginAt: "2026-11-12T12:00:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    modifiedAt: "2026-11-12T12:00:00Z",
    notes: null,
    roles: [
      {
        roleId: "role-super-user",
        roleNameEn: "Super Operator",
        roleNameAr: "مدير النظام العام",
        roleCode: "SuperUser",
        tenantId: "tenant-ahly",
        tenantName: "Al Ahly SC",
        inheritToChildren: true,
        expiresAt: "2027-01-01T00:00:00Z",
      },
    ],
    permissions: [
      "crm.leads.view",
      "crm.leads.create",
      "crm.opportunities.manage",
      "customer-accounts.view",
    ],
    tenantId: "tenant-ahly",
    tenantName: "Al Ahly SC",
    isSuperUser: true,
    isProtected: true,
    isAccountActivated: true,
    mustChangePassword: false,
    restrictedFields: {
      "crm.opportunity": ["commissionRate", "marginSecret"],
    },
  };

  it.each(["false", "true", 1, null])("does not coerce a malformed platform grant %j", (value) => {
    const profile = JSON.stringify({ ...samplePrincipalJson, tenantId: null, isSuperUser: value });
    expect(AuthMapper.userFromJson(profile).isSuperUser).toBe(false);
  });

  it.each([
    { principalType: "customer_account" },
    { principalType: null },
    { isOperationalUser: false },
    { id: "" },
  ])("rejects an incompatible operational profile %j", (overrides) => {
    const profile = { ...samplePrincipalJson, ...overrides };
    expect(() => AuthMapper.userFromJson(profile as never)).toThrow("invalid_user_profile");
    expect(AuthMapper.userFromUnknown(profile)).toBeNull();
  });

  it("preserves account type across profile updates and rejects contradictory customer payloads", () => {
    const payload = {
      id: "one",
      username: "name",
      tenantId: "org",
      isActive: true,
      isEmailVerified: true,
      isPhoneVerified: false,
    };
    const customer = AuthMapper.customerAccountFromJson(payload);
    expect(customer.update({ firstName: "New" })).toMatchObject({
      principalType: "customer_account",
      isOperationalUser: false,
    });
    expect(AuthMapper.userFromJson(samplePrincipalJson)).toMatchObject({
      principalType: "user",
      isOperationalUser: true,
    });
    for (const extra of [
      { principalType: "user" },
      { isOperationalUser: true },
      { restrictedFields: { Contact: ["salary"] } },
    ]) {
      expect(() => AuthMapper.customerAccountFromJson({ ...payload, ...extra })).toThrow(
        "invalid_customer_account_profile",
      );
    }
  });

  it("maps /auth/user/principal profile JSON into SessionPrincipal entity with full roles and permissions preservation", () => {
    const user = AuthMapper.userFromJson(samplePrincipalJson);

    expect(user).toBeInstanceOf(SessionPrincipal);
    expect(user.id).toBe("user-guid-001");
    expect(user.username).toBe("ahly.user");
    expect(user.firstName).toBe("Amr");
    expect(user.lastName).toBe("Farouk");
    expect(user.fullName).toBe("Amr Farouk");
    expect(user.email).toBe("user@ahly.eg");
    expect(user.tenantId).toBe("tenant-ahly");
    expect(user.isSuperUser).toBe(true);
    expect(user.isProtected).toBe(true);

    // Roles mapping
    expect(user.roles).toBeDefined();
    expect(user.roles?.length).toBe(1);
    expect(user.roles?.[0].roleId).toBe("role-super-user");
    expect(user.roles?.[0].roleName).toBe("Super Operator");
    expect(user.roles?.[0].roleCode).toBe("SuperUser");
    expect(user.roles?.[0].tenantId).toBe("tenant-ahly");
    expect(user.roles?.[0].expiresAt).toBe("2027-01-01T00:00:00Z");

    // Permissions preservation
    expect(user.permissions).toEqual([
      "crm.leads.view",
      "crm.leads.create",
      "crm.opportunities.manage",
      "customer-accounts.view",
    ]);

    // Restricted fields
    expect(user.restrictedFields).toEqual({
      "crm.opportunity": ["commissionRate", "marginSecret"],
    });
  });

  it("defensively parses double-serialized stringified JSON from API responses", () => {
    const stringified = JSON.stringify(samplePrincipalJson);
    const user = AuthMapper.userFromJson(stringified);

    expect(user.id).toBe("user-guid-001");
    expect(user.roles?.[0].roleCode).toBe("SuperUser");
    expect(user.permissions).toContain("crm.leads.view");
  });

  it("keeps operational and customer profiles separate at login and MFA", () => {
    const userProfile = { ...samplePrincipalJson, isSuperUser: false };
    const customerAccount = { id: "customer-id", username: "subscriber" };
    const payload = { accessToken: "fixture", expiresAt: "", customerAccount };
    expect(LoginResponseModel.fromJson(payload).userProfile).toBeNull();
    expect(Verify2FAResponseModel.fromJson(payload).userProfile).toBeNull();
    const mixed = { ...payload, userProfile };
    expect(LoginResponseModel.fromJson(mixed).userProfile).toEqual(userProfile);
    expect(Verify2FAResponseModel.fromJson(mixed).userProfile).toEqual(userProfile);
    const principal = AuthMapper.userFromUnknown(userProfile);
    expect(principal?.isOperationalUser).toBe(true);
    expect(principal?.update({ firstName: "Sam" }).isOperationalUser).toBe(true);
    expect(AuthMapper.userFromUnknown(customerAccount)).toBeNull();
    expect(AuthMapper.userFromUnknown(JSON.stringify(customerAccount))).toBeNull();
    expect(AuthMapper.userFromUnknown("{")).toBeNull();
  });

  it("userFromUnknown correctly resolves SessionPrincipal instances, strings, objects, and nulls", () => {
    const userInstance = AuthMapper.userFromJson(samplePrincipalJson);
    expect(AuthMapper.userFromUnknown(userInstance)).toBe(userInstance);

    const fromObj = AuthMapper.userFromUnknown(samplePrincipalJson);
    expect(fromObj?.id).toBe("user-guid-001");

    const fromStr = AuthMapper.userFromUnknown(JSON.stringify(samplePrincipalJson));
    expect(fromStr?.id).toBe("user-guid-001");

    expect(AuthMapper.userFromUnknown(null)).toBeNull();
    expect(AuthMapper.userFromUnknown(undefined)).toBeNull();
    expect(AuthMapper.userFromUnknown(12345)).toBeNull();
  });

  it("Verify2FAResponseModel.fromJson preserves requireMfaEnrollment flag", () => {
    const enrolledModel = Verify2FAResponseModel.fromJson({
      accessToken: "jwt-2fa",
      expiresAt: "2026-12-01T00:00:00Z",
      mustChangePassword: false,
      requireMfaEnrollment: true,
    });
    expect(enrolledModel.requireMfaEnrollment).toBe(true);

    const defaultModel = Verify2FAResponseModel.fromJson({
      accessToken: "jwt-2fa",
      expiresAt: "2026-12-01T00:00:00Z",
    });
    expect(defaultModel.requireMfaEnrollment).toBe(false);
  });

  it("maps impersonation metadata into SessionPrincipal and rejects malformed or customer flags", () => {
    const impersonated = AuthMapper.userFromJson({
      ...samplePrincipalJson,
      isImpersonating: true,
      impersonatorUserId: "  enc-admin-1  ",
      impersonatorUsername: "admin",
      impersonationExpiresAtUtc: "2027-01-02T12:00:00Z",
    });
    expect(impersonated.isImpersonating).toBe(true);
    expect(impersonated.impersonatorUserId).toBe("enc-admin-1");
    expect(impersonated.impersonatorUsername).toBe("admin");
    expect(impersonated.impersonationExpiresAtUtc).toBe("2027-01-02T12:00:00Z");

    const fromDoubleSerialized = AuthMapper.userFromUnknown(
      JSON.stringify({
        ...samplePrincipalJson,
        isImpersonating: true,
        impersonatorUserId: "enc-admin-2",
        impersonatorUsername: " ",
        impersonationExpiresAtUtc: "2027-01-02T13:00:00Z",
      }),
    );
    expect(fromDoubleSerialized?.isImpersonating).toBe(true);
    expect(fromDoubleSerialized?.impersonatorUserId).toBe("enc-admin-2");
    expect(fromDoubleSerialized?.impersonatorUsername).toBeNull();
    expect(fromDoubleSerialized?.impersonationExpiresAtUtc).toBe("2027-01-02T13:00:00Z");

    for (const malformed of [undefined, false, "true", "false", 1, null]) {
      const parsed = AuthMapper.userFromJson({
        ...samplePrincipalJson,
        isImpersonating: malformed as never,
        impersonatorUserId: "enc-should-clear",
        impersonatorUsername: "should-clear",
        impersonationExpiresAtUtc: "2027-01-02T12:00:00Z",
      });
      expect(parsed.isImpersonating).toBe(false);
      expect(parsed.impersonatorUserId).toBeNull();
      expect(parsed.impersonatorUsername).toBeNull();
      expect(parsed.impersonationExpiresAtUtc).toBeNull();
    }

    const customerPayload = {
      id: "cust-1",
      username: "member",
      tenantId: "org",
      isActive: true,
      isEmailVerified: true,
      isPhoneVerified: false,
    };
    for (const extra of [
      { isImpersonating: true },
      { isImpersonating: false },
      { impersonatorUserId: "enc-admin-1" },
      { impersonatorUsername: "admin" },
      { impersonationExpiresAtUtc: "2027-01-02T12:00:00Z" },
    ]) {
      expect(() => AuthMapper.customerAccountFromJson({ ...customerPayload, ...extra })).toThrow(
        "invalid_customer_account_profile",
      );
    }
  });
});
