import { afterEach, describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { secureTokenService } from "@core/common/secure-token-service";
import { useAppStore } from "@core/store/useAppStore";
import { AuthService } from "../../services/AuthService";
import { AuthRepository } from "../AuthRepository";

const customer = {
  id: "account-id",
  tenantId: "tenant-id",
  username: "member",
  firstName: "Amal",
  lastName: null,
  imageUrl: "/member.png",
  isActive: true,
  isEmailVerified: true,
  isPhoneVerified: false,
  email: null,
  phoneNumber: null,
};

function fixture(profile: unknown = customer) {
  const api = {
    get: vi.fn().mockResolvedValue(profile),
    getPublic: vi.fn().mockResolvedValue(profile),
    postPublic: vi.fn(),
    post: vi.fn(),
  };
  const service = new AuthService(api as unknown as IApiService);
  return { api, service, repo: new AuthRepository(service) };
}

afterEach(() => {
  secureTokenService.clearTokens();
  useAppStore.setState({ principalType: null });
  vi.restoreAllMocks();
});

describe("customer account self profile", () => {
  it("restores the stored customer family with tenant context and no operational grants", async () => {
    useAppStore.setState({ principalType: "customer_account" });
    const { api, repo } = fixture();
    expect(await repo.getCurrentPrincipal()).toMatchObject({
      id: customer.id,
      tenantId: customer.tenantId,
      profileImageUrl: customer.imageUrl,
      roles: [],
      permissions: [],
      isOperationalUser: false,
      isSuperUser: false,
      isTenantSuperUser: false,
    });
    expect(api.get).toHaveBeenCalledWith("/v1/customer-accounts/current");
  });

  it("checks the incoming customer token before replacing a user session", async () => {
    useAppStore.setState({ principalType: "user" });
    const { api, repo } = fixture();
    await repo.getCurrentPrincipal("customer_account", "incoming");
    expect(api.getPublic).toHaveBeenCalledWith(
      "/v1/customer-accounts/current",
      undefined,
      expect.anything(),
      { headers: { Authorization: "Bearer incoming" } },
    );
    expect(api.get).not.toHaveBeenCalled();
  });

  it("checks an incoming signup token against the operational profile without refreshing the old session", async () => {
    const { api, repo } = fixture({
      id: "owner",
      username: "owner",
      tenantId: "org",
      permissions: [],
    });
    const profile = await repo.getCurrentPrincipal("user", "new-owner-token");
    expect(profile.principalType).toBe("user");
    expect(api.getPublic).toHaveBeenCalledWith(
      "/v1/auth/user/principal",
      undefined,
      expect.anything(),
      { headers: { Authorization: "Bearer new-owner-token" } },
    );
    expect(api.get).not.toHaveBeenCalled();
    await expect(repo.getCurrentPrincipal("user", "")).rejects.toThrow("invalid_principal_token");
    expect(api.getPublic).toHaveBeenCalledTimes(1);
  });

  it("preserves the operational principal route on a fresh user entry", async () => {
    useAppStore.setState({ principalType: "customer_account" });
    const { api, repo } = fixture({ id: "user", username: "user", permissions: ["roles.view"] });
    expect((await repo.getCurrentPrincipal("user")).permissions).toEqual(["roles.view"]);
    expect(api.get).toHaveBeenCalledWith("/v1/auth/user/principal");
  });

  it.each([
    { tenantId: "" },
    { tenantId: null },
    { id: "" },
    { isActive: false },
    { roles: ["user"] },
    { permissions: ["roles.view"] },
    { isSuperUser: true },
    { userTypeName: "User" },
  ])("rejects an invalid or privileged customer self response %j", async (override) => {
    const { repo, api } = fixture({ ...customer, ...override });
    await expect(repo.getCurrentPrincipal("customer_account")).rejects.toThrow(
      "invalid_customer_account_profile",
    );
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it("rejects a blank callback token before falling back to the previous session", async () => {
    const { repo, api } = fixture();
    await expect(repo.getCurrentPrincipal("customer_account", "")).rejects.toThrow(
      "missing_customer_account_token",
    );
    expect(api.getPublic).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("never routes an unknown or legacy family to user", async () => {
    const { repo, api } = fixture();
    await expect(repo.getCurrentPrincipal("retired" as never)).rejects.toThrow(
      "invalid_principal_type",
    );
    expect(api.get).not.toHaveBeenCalled();
  });

  it("discards a profile returned after store-only revocation", async () => {
    const { repo, service, api } = fixture();
    vi.spyOn(service, "verify2FA").mockResolvedValue({
      accessToken: "late",
      expiresAt: "",
    } as Awaited<ReturnType<AuthService["verify2FA"]>>);
    api.getPublic.mockImplementationOnce(async () => {
      useAppStore.getState().logout();
      return { id: "former", username: "former", permissions: ["roles.view"] };
    });
    await expect(repo.verify2FA("former", null, "123456", undefined, "pending")).rejects.toThrow();
    expect(api.getPublic).toHaveBeenCalledOnce();
    expect(secureTokenService.getAccessToken()).toBeFalsy();
    expect(useAppStore.getState().isAuthenticated).toBe(false);
  });

  it("does not publish an incoming operational token when verification fails", async () => {
    const { repo, service, api } = fixture({ id: "", permissions: [] });
    secureTokenService.setAccessToken("previous");
    vi.spyOn(service, "verify2FA").mockResolvedValue({
      accessToken: "fresh",
      expiresAt: "",
    } as Awaited<ReturnType<AuthService["verify2FA"]>>);
    await expect(repo.verify2FA("owner", null, "123456", undefined, "pending")).rejects.toThrow();
    expect(secureTokenService.getAccessToken()).toBe("previous");
    expect(api.get).not.toHaveBeenCalled();
  });

  it("keeps an existing token intact when the customer self check fails on MFA", async () => {
    const { repo, service, api } = fixture({ ...customer, tenantId: "" });
    secureTokenService.setAccessToken("previous");
    vi.spyOn(service, "verify2FA").mockResolvedValue({
      accessToken: "fresh",
      expiresAt: "",
    } as Awaited<ReturnType<AuthService["verify2FA"]>>);
    await expect(
      repo.verify2FA("member", null, "123456", undefined, "pending", false, {
        principalType: "customer_account",
      }),
    ).rejects.toThrow("invalid_customer_account_profile");
    expect(secureTokenService.getAccessToken()).toBe("previous");
    expect(api.get).not.toHaveBeenCalled();
  });

  it("does not trust an inline operational profile on customer MFA", async () => {
    const { api, repo, service } = fixture();
    vi.spyOn(service, "verify2FA").mockResolvedValue({
      accessToken: "fresh",
      expiresAt: "",
      userProfile: { ...customer, permissions: ["roles.view"] },
    } as unknown as Awaited<ReturnType<AuthService["verify2FA"]>>);
    const result = await repo.verify2FA("member", null, "123456", undefined, "pending", false, {
      principalType: "customer_account",
    });
    expect(result.user).toMatchObject({ id: customer.id, permissions: [], roles: [] });
    expect(api.getPublic).toHaveBeenCalledTimes(1);
  });
});
