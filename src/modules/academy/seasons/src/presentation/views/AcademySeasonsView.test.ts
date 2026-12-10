import { describe, expect, it } from "vitest";
import { en as seasonsEn } from "../../../locales/seasons.en";
import { validateCreateSeason } from "./AcademySeasonsView";

function translate(key: string): string {
  const parts = key.split(".");
  let current: unknown = seasonsEn;
  for (const part of parts) {
    if (!current || typeof current !== "object" || !(part in current)) return key;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : key;
}

describe("validateCreateSeason", () => {
  it("returns actionable feedback for every required field", () => {
    expect(
      validateCreateSeason(
        { nameEn: "", nameAr: " ", startDate: "", endDate: "" },
        translate,
      ),
    ).toEqual({
      nameEn: "Enter the season name in English.",
      nameAr: "Enter the season name in Arabic.",
      startDate: "Select a start date.",
      endDate: "Select an end date.",
    });
  });

  it("rejects an end date that is not after the start date", () => {
    expect(
      validateCreateSeason(
        {
          nameEn: "2027 Season",
          nameAr: "موسم ٢٠٢٧",
          startDate: "2027-09-01",
          endDate: "2027-09-01",
        },
        translate,
      ),
    ).toEqual({ endDate: "The end date must be after the start date." });
  });
});
