import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { SignupThemeProvider } from "@core/providers/signup-theme";
import { VerificationStep } from "../components/verify/VerificationStep";
import type { SignupWizardViewModel } from "../viewmodels/useSignupWizard";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
  }),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    resolvedTheme: "light",
    setTheme: vi.fn(),
  }),
}));

vi.mock("@modules/auth/core", () => ({
  AuthOtpInput: ({
    idPrefix,
    value,
    onChange,
    length = 6,
  }: {
    idPrefix?: string;
    value: string;
    onChange: (v: string) => void;
    length?: number;
  }) => (
    <input
      data-testid={`auth-otp-${idPrefix ?? "otp"}`}
      data-length={String(length)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
  AuthSecurityNote: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="auth-security-note">{children}</div>
  ),
}));

describe("Signup VerificationStep Auth Campus OTP integration", () => {
  it("renders unified AuthOtpInput (6 digits) with security note and zero demo bypass hint", () => {
    const setOtpCode = vi.fn();
    const mockWizard = {
      otpCode: "",
      setOtpCode,
      isSubmitting: false,
      otpResendCooldown: 0,
      error: "",
      wizardData: { email: "founder@scripe.test" },
      verifyOtp: vi.fn(),
      resendOtp: vi.fn(),
      changeEmail: vi.fn(),
    } as unknown as SignupWizardViewModel;

    render(
      <SignupThemeProvider>
        <VerificationStep wizard={mockWizard} />
      </SignupThemeProvider>,
    );

    const input = screen.getByTestId("auth-otp-signup-otp");
    expect(input).toHaveAttribute("data-length", "6");
    fireEvent.change(input, { target: { value: "111222" } });
    expect(setOtpCode).toHaveBeenCalledWith("111222");

    expect(screen.getByTestId("auth-security-note")).toBeInTheDocument();
    expect(screen.queryByText(/000000/)).not.toBeInTheDocument();
  });
});
