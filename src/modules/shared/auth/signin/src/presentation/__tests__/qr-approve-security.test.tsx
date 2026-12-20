import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { matchAppRoute } from "@core/config/app-route-manifest";
import { buildPostAuthEntryUrl } from "@core/common/redirect-safety";

const { mockApproveQrSignIn, mockRejectQrSignIn, mockReplace, mockSearchParams } = vi.hoisted(
  () => ({
    mockApproveQrSignIn: vi.fn(),
    mockRejectQrSignIn: vi.fn(),
    mockReplace: vi.fn(),
    mockSearchParams: { value: new URLSearchParams() },
  }),
);

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  useSearchParams: () => mockSearchParams.value,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
  }),
}));

vi.mock("@modules/auth/di", () => ({
  getAuthContainer: () => ({
    authRepository: {
      approveQrSignIn: mockApproveQrSignIn,
      rejectQrSignIn: mockRejectQrSignIn,
    },
  }),
}));

import { QrApprovePageContent } from "../components/QrApprovePageContent";

describe("QR Approve security hardening (AU-01 / SCRIPE-1113)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApproveQrSignIn.mockResolvedValue(undefined);
    mockRejectQrSignIn.mockResolvedValue(undefined);
    mockSearchParams.value = new URLSearchParams(
      "session=qr-session-123&device=MacBook+Pro+CEO&loc=London+Office",
    );
  });

  it("classifies /qr-approve as shell_authenticated and preserves post-login returnPath", () => {
    expect(matchAppRoute("/qr-approve")?.binding).toBe("shell_authenticated");
    expect(buildPostAuthEntryUrl({ redirect: "/qr-approve?token=abc" })).toBe(
      "/?redirect=%2Fqr-approve%3Ftoken%3Dabc",
    );
  });

  it("ignores spoofable ?device= and ?loc= query parameters in UI and approve payload", async () => {
    render(<QrApprovePageContent />);

    expect(screen.queryByText(/MacBook Pro CEO/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/London Office/i)).not.toBeInTheDocument();
    expect(screen.getByText("tenantStatus.unverifiedDeviceNotice")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "auth.qr.approve" }));

    await waitFor(() => {
      expect(mockApproveQrSignIn).toHaveBeenCalledWith("qr-session-123", undefined);
    });
  });

  it("redirects to /login when no session token is provided", async () => {
    mockSearchParams.value = new URLSearchParams();
    render(<QrApprovePageContent />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/login");
    });
  });
});
