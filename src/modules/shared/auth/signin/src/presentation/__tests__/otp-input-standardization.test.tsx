import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { TwoFactorForm } from "../components/TwoFactorForm";
import { PhoneOtpForm } from "../components/PhoneOtpForm";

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

const mockSetCode = vi.fn();
vi.mock("../viewmodels/usePhoneOtpViewModel", () => ({
  usePhoneOtpViewModel: () => ({
    step: "code",
    phone: "+966500000000",
    setPhone: vi.fn(),
    code: "",
    setCode: mockSetCode,
    error: "",
    shakeKey: 0,
    isLoading: false,
    cooldown: 0,
    availableWorkspaces: [],
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    resendOtp: vi.fn(),
    selectWorkspace: vi.fn(),
    changeNumber: vi.fn(),
  }),
}));

describe("OTP input standardization onto AuthOtpInput (3+3 grouped cells)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders TwoFactorForm TOTP input via AuthOtpInput with 6 LTR numeric cells", () => {
    const setTwoFactorCode = vi.fn();
    const { container } = render(
      <TwoFactorForm
        twoFactorCode="123"
        setTwoFactorCode={setTwoFactorCode}
        isVerifying2FA={false}
        useBackupCode={false}
        toggleBackupCode={vi.fn()}
        error=""
        isRTL={true}
        handleVerify2FA={vi.fn()}
        goBackToCredentials={vi.fn()}
      />,
    );

    const group = container.querySelector("fieldset.otp.otp-sm");
    expect(group).toHaveAttribute("dir", "ltr");
    const cells = container.querySelectorAll("fieldset.otp input");
    expect(cells).toHaveLength(6);
    fireEvent.change(cells[3], { target: { value: "4" } });
    expect(setTwoFactorCode).toHaveBeenCalledWith("1234");
  });

  it("renders PhoneOtpForm verification input via AuthOtpInput with 6 LTR numeric cells", () => {
    const { container } = render(
      <PhoneOtpForm onSuccess={vi.fn()} onBack={vi.fn()} isRTL={true} />,
    );

    const group = container.querySelector("fieldset.otp.otp-sm");
    expect(group).toHaveAttribute("dir", "ltr");
    const cells = container.querySelectorAll("fieldset.otp input");
    expect(cells).toHaveLength(6);
    fireEvent.change(cells[0], { target: { value: "6" } });
    expect(mockSetCode).toHaveBeenCalledWith("6");
  });
});
