import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { IApiService } from "@core/interfaces/api.interface";
import { AuthService } from "../../../../core/data/services/AuthService";
import { AUTH_CORE_ENDPOINTS } from "../../../../core/data/services/auth-core.endpoints";
import { PasskeyPrompt } from "../components/PasskeyPrompt";
import { CredentialsForm } from "../components/CredentialsForm";
import { MoreWaysSheet } from "../components/MoreWaysSheet";

const { mockBeginPasskeyAuth, mockVerifyPasskeyAuth, mockAssertPasskey, mockIsWebAuthnAvailable } =
  vi.hoisted(() => ({
    mockBeginPasskeyAuth: vi.fn(),
    mockVerifyPasskeyAuth: vi.fn(),
    mockAssertPasskey: vi.fn(),
    mockIsWebAuthnAvailable: vi.fn(),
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

vi.mock("@modules/auth/di", () => ({
  authContainer: {
    authRepository: {
      beginPasskeyAuth: (...args: unknown[]) => mockBeginPasskeyAuth(...args),
      verifyPasskeyAuth: (...args: unknown[]) => mockVerifyPasskeyAuth(...args),
    },
  },
}));

vi.mock("@core/services/webauthn.service", () => ({
  assertPasskey: (...args: unknown[]) => mockAssertPasskey(...args),
  isWebAuthnAvailable: (...args: unknown[]) => mockIsWebAuthnAvailable(...args),
  bufferToBase64Url: (buf: ArrayBuffer) =>
    Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
}));

describe("Passkey Sign-In Contract & Components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsWebAuthnAvailable.mockResolvedValue(true);
  });

  it("AuthService.beginPasskeyAuth normalizes flat PasskeyAuthenticationOptions and forwards challengeToken & clientExtensionResults in verifyPasskeyAuth", async () => {
    const api = {
      postPublic: vi
        .fn()
        .mockResolvedValueOnce({
          challenge: "flat-challenge-b64url",
          rpId: "localhost",
          timeout: 60000,
          allowCredentials: [{ id: "cred-1", type: "public-key", transports: ["internal"] }],
          userVerification: "required",
          challengeToken: "signed-challenge-tok-999",
        })
        .mockResolvedValueOnce({
          accessToken: "jwt-access",
          refreshToken: "jwt-refresh",
          mustChangePassword: true,
        }),
    } as unknown as IApiService;

    const service = new AuthService(api);
    const begin = await service.beginPasskeyAuth("user@scripe.test", "tenant-1");

    expect(api.postPublic).toHaveBeenNthCalledWith(1, AUTH_CORE_ENDPOINTS.PASSKEY.AUTH_BEGIN, {
      identifier: "user@scripe.test",
      tenantId: "tenant-1",
    });
    expect(begin).toMatchObject({
      challenge: "flat-challenge-b64url",
      rpId: "localhost",
      timeout: 60000,
      userVerification: "required",
      challengeToken: "signed-challenge-tok-999",
      allowCredentials: [{ id: "cred-1", type: "public-key", transports: ["internal"] }],
    });

    const verified = await service.verifyPasskeyAuth({
      credentialId: "Y3JlZC0x",
      rawId: "Y3JlZC0x",
      clientDataJSON: "Y2xpZW50",
      authenticatorData: "YXV0aA",
      signature: "c2ln",
      userHandle: "dXNlcg",
      challengeToken: begin.challengeToken,
      clientExtensionResults: { credProps: { rk: true } },
      tenantId: "tenant-1",
    });

    expect(api.postPublic).toHaveBeenNthCalledWith(
      2,
      AUTH_CORE_ENDPOINTS.PASSKEY.AUTH_VERIFY,
      expect.objectContaining({
        challengeToken: "signed-challenge-tok-999",
        clientExtensionResults: { credProps: { rk: true } },
        tenantId: "tenant-1",
      }),
    );
    expect(verified.mustChangePassword).toBe(true);
    expect(verified.accessToken).toBe("jwt-access");
  });

  it("PasskeyPrompt renders passkey-authenticate-btn, consumes flat begin response without .options errors, and preserves mustChangePassword", async () => {
    mockBeginPasskeyAuth.mockResolvedValue({
      challenge: "flat-challenge-123",
      rpId: "localhost",
      timeout: 60000,
      userVerification: "required",
      challengeToken: "tok-flat-123",
      allowCredentials: [{ id: "cred-1", type: "public-key", transports: ["internal"] }],
    });
    mockAssertPasskey.mockResolvedValue({
      credentialIdBase64: "cred-1",
      authenticatorDataBase64: "auth-data",
      clientDataJsonBase64: "client-data",
      signatureBase64: "sig-data",
      userHandleBase64: "user-handle",
      clientExtensionResults: { uvm: [[1, 2, 4]] },
    });
    mockVerifyPasskeyAuth.mockResolvedValue({
      accessToken: "acc-1",
      refreshToken: "ref-1",
      mustChangePassword: true,
    });

    const onSuccess = vi.fn();
    render(
      <PasskeyPrompt
        onSuccess={onSuccess}
        onBack={vi.fn()}
        isRTL={false}
        tenantId="tenant-1"
        identifier="founder@scripe.test"
      />,
    );

    const submitBtn = screen.getByTestId("passkey-authenticate-btn");
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockVerifyPasskeyAuth).toHaveBeenCalledWith({
        challengeToken: "tok-flat-123",
        challengeId: undefined,
        credentialId: "cred-1",
        rawId: "cred-1",
        clientDataJSON: "client-data",
        authenticatorData: "auth-data",
        signature: "sig-data",
        userHandle: "user-handle",
        clientExtensionResults: { uvm: [[1, 2, 4]] },
        tenantId: "tenant-1",
      });
    });

    expect(mockBeginPasskeyAuth).toHaveBeenCalledWith("founder@scripe.test", "tenant-1");
    expect(onSuccess).toHaveBeenCalledWith({
      accessToken: "acc-1",
      refreshToken: "ref-1",
      mustChangePassword: true,
    });
  });

  it("CredentialsForm exposes more-ways trigger and MoreWaysSheet exposes passkey row", () => {
    const onOpenMoreWays = vi.fn();
    const onSelectPasskey = vi.fn();
    render(
      <>
        <CredentialsForm
          formData={{ identifier: "user@test.com", password: "", staySignedIn: false }}
          showPassword={false}
          isLoading={false}
          isFormValid={false}
          error=""
          shakeKey={0}
          isRTL={false}
          updateField={vi.fn()}
          togglePasswordVisibility={vi.fn()}
          handleLogin={vi.fn()}
          onOpenMoreWays={onOpenMoreWays}
        />
        <MoreWaysSheet
          open={true}
          onClose={vi.fn()}
          isPlatformMode={true}
          overflowProviders={[]}
          onSelectProvider={vi.fn()}
          onSelectPasskey={onSelectPasskey}
          onSelectMagicLink={vi.fn()}
          onSelectPhoneOtp={vi.fn()}
          onSelectQrLogin={vi.fn()}
          onSelectEnterpriseSso={vi.fn()}
        />
      </>,
    );

    fireEvent.click(screen.getByTestId("more-ways-trigger"));
    expect(onOpenMoreWays).toHaveBeenCalledTimes(1);

    const passkeyRow = screen.getByTestId("more-ways-passkey");
    expect(passkeyRow).toBeInTheDocument();
    fireEvent.click(passkeyRow);
    expect(onSelectPasskey).toHaveBeenCalledTimes(1);
  });

  it("PasskeyPrompt routes hybrid Requires2FA verification directly to onTwoFactorRequired without invoking onSuccess (FE-HIGH-05)", async () => {
    mockBeginPasskeyAuth.mockResolvedValueOnce({
      challenge: "passkey-2fa-chal",
      challengeToken: "chal-tok-2fa",
    });
    mockAssertPasskey.mockResolvedValueOnce({
      credentialIdBase64: "cred-id",
      clientDataJsonBase64: "cd-json",
      authenticatorDataBase64: "auth-data",
      signatureBase64: "sig",
      userHandleBase64: null,
      clientExtensionResults: {},
    });
    mockVerifyPasskeyAuth.mockResolvedValueOnce({
      accessToken: "",
      refreshToken: "",
      requires2FA: true,
      twoFactorPendingToken: "pending-2fa-from-passkey",
      staySignedIn: true,
    });

    const onSuccess = vi.fn();
    const onTwoFactorRequired = vi.fn();
    render(
      <PasskeyPrompt
        onSuccess={onSuccess}
        onTwoFactorRequired={onTwoFactorRequired}
        onBack={vi.fn()}
        isRTL={false}
        tenantId="tenant-1"
      />,
    );

    fireEvent.click(screen.getByTestId("passkey-authenticate-btn"));

    await waitFor(() => {
      expect(onTwoFactorRequired).toHaveBeenCalledWith("pending-2fa-from-passkey", true);
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
