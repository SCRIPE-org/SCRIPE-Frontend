import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QrPassCard, isValidQrPngDataUri } from "../qr-pass-card";
import { WhatsAppShareButton } from "../whatsapp-share-button";
import { PrintActionButton } from "../print-action-button";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, any>) => params?.defaultValue ?? key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    cardStyle: "default",
    badgeStyle: "pill",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

describe("QrPassCard, WhatsAppShareButton & PrintActionButton", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates strict PNG base64 regex and renders quiet-zone container", () => {
    const validUri =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    expect(isValidQrPngDataUri(validUri)).toBe(true);
    expect(isValidQrPngDataUri("data:image/svg+xml,<svg onload=alert(1)></svg>")).toBe(false);
    expect(isValidQrPngDataUri("javascript:alert(1)")).toBe(false);

    render(
      <QrPassCard
        issuerName="Al-Ahly Academy"
        issuerSubtitle="Main Branch"
        holderPrimaryName="Tariq Al-Mansour"
        credentialId="ATH-00001"
        qrCodeDataUri={validUri}
        publicUrl="/academy/card/tok123"
        whatsappPhone="+966 50 123 4567"
        whatsappMessage="Pass link"
      />,
    );

    const img = screen.getByAltText("QR pass for ATH-00001");
    expect(img).toHaveAttribute("src", validUri);
    expect(img.parentElement?.className).toContain("bg-white");
  });

  it("rejects non-PNG or malformed data URIs safely with an alert fallback", () => {
    render(
      <QrPassCard
        issuerName="Al-Ahly Academy"
        holderPrimaryName="Tariq Al-Mansour"
        credentialId="ATH-00001"
        qrCodeDataUri="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="
        showActions={false}
      />,
    );

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid QR code format");
  });

  it("opens WhatsApp with noopener,noreferrer and disables when phone is missing", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    const { rerender } = render(
      <WhatsAppShareButton phone="+966-50-111-2222" message="Hello Pass" />,
    );

    const btn = screen.getByRole("button", { name: /Share via WhatsApp/i });
    fireEvent.click(btn);
    expect(openSpy).toHaveBeenCalledWith(
      "https://wa.me/966501112222?text=Hello%20Pass",
      "_blank",
      "noopener,noreferrer",
    );

    rerender(<WhatsAppShareButton phone={null} message="Hello Pass" />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("invokes print handler on PrintActionButton click", () => {
    const onPrint = vi.fn();
    render(<PrintActionButton onPrint={onPrint} />);

    fireEvent.click(screen.getByRole("button", { name: /Print/i }));
    expect(onPrint).toHaveBeenCalledTimes(1);
  });
});
