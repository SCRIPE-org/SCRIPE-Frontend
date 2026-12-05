import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { AthleteCard } from "./AthleteCard";
import type { AthleteCard as AthleteCardModel } from "../../domain/entities/AcademyAthlete";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      String(params?.defaultValue ?? key),
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    cardStyle: "default",
    badgeStyle: "pill",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

const VALID_PNG_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const ALT_PNG_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC";

function makeCardData(overrides: Partial<AthleteCardModel> = {}): AthleteCardModel {
  return {
    membershipNumber: "ATH-00001",
    firstNameEn: "Tariq",
    lastNameEn: "Al-Mansour",
    firstNameAr: "طارق",
    lastNameAr: "المنصور",
    academyNameEn: "Al-Hilal Academy",
    academyNameAr: "أكاديمية الهلال",
    primaryBranchNameEn: "Riyadh Main",
    primaryBranchNameAr: "الفرع الرئيسي",
    sports: [{ sportNameEn: "Football", sportNameAr: "كرة القدم" }],
    status: "Active",
    intakeDate: "2026-09-01",
    cardToken: "2cBrAlKYXshLSecretBearerTokenSuffix",
    qrCodeDataUri: VALID_PNG_URI,
    ...overrides,
  };
}

describe("AthleteCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders public cardData QR image, valid intake date, and never exposes bearer cardToken prefix", () => {
    render(<AthleteCard cardData={makeCardData()} showActions={false} />);

    const qrImg = screen.getByAltText("Tariq Al-Mansour");
    expect(qrImg).toHaveAttribute("src", VALID_PNG_URI);
    expect(screen.getByText("ATH-00001")).toBeInTheDocument();
    expect(screen.getByText("2026-09-01")).toBeInTheDocument();

    expect(screen.queryByText(/2cBrAlKYXshL/)).toBeNull();
    expect(screen.queryByText(/SecretBearerToken/)).toBeNull();
  });

  it("hides sentinel intakeDate values (0001-01-01 and pre-1900 dates)", () => {
    const { rerender } = render(
      <AthleteCard cardData={makeCardData({ intakeDate: "0001-01-01" })} showActions={false} />,
    );

    expect(screen.queryByText("0001-01-01")).toBeNull();
    expect(screen.queryByText("academyAthletes.intakeDateLabel")).toBeNull();

    rerender(
      <AthleteCard cardData={makeCardData({ intakeDate: "1899-12-31" })} showActions={false} />,
    );
    expect(screen.queryByText("1899-12-31")).toBeNull();
    expect(screen.queryByText("academyAthletes.intakeDateLabel")).toBeNull();
  });

  it("prefers authenticated qrData.qrCodeDataUri over cardData.qrCodeDataUri when present", () => {
    render(
      <AthleteCard
        cardData={makeCardData()}
        qrData={{
          membershipNumber: "ATH-00001",
          cardToken: "2cBrAlKYXshLSecretBearerTokenSuffix",
          cardUrl: "/academy/card/2cBrAlKYXshLSecretBearerTokenSuffix",
          qrCodeDataUri: ALT_PNG_URI,
        }}
        showActions={false}
      />,
    );

    expect(screen.getByAltText("Tariq Al-Mansour")).toHaveAttribute("src", ALT_PNG_URI);
  });
});
