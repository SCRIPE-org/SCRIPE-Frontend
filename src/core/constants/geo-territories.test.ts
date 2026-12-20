import { describe, expect, it } from "vitest";
import { getGeoTerritory, formatInternationalAddress, validatePostalCode } from "./geo-territories";

describe("territory selection for tenant and venue addresses", () => {
  it.each(["EG", "SA", "AE", "US", "GB", "DE", "QA", "KW", "BH", "OM", "JO", "MA"])(
    "keeps the bilingual %s catalog available for lowercase selections",
    (code) => {
      const territory = getGeoTerritory(code.toLowerCase());
      expect(territory.code).toBe(code);
      expect(territory.nameAr).toMatch(/[\u0600-\u06ff]/);
      expect(territory.name).toMatch(/[A-Za-z]/);
      expect(territory.states.length).toBeGreaterThan(0);
      expect(territory).toBe(getGeoTerritory(code));
    },
  );
  it("distinguishes required, optional and fallback postal rules", () => {
    expect(validatePostalCode("EG", " 01234 ")).toBe(true);
    expect(validatePostalCode("eg", "1234")).toBe(false);
    expect(validatePostalCode("EG", " ")).toBe(false);
    expect(validatePostalCode("AE")).toBe(true);
    expect(validatePostalCode("US", "12345-6789")).toBe(true);
    expect(validatePostalCode("CA", "k1a 0b1")).toBe(true);
    expect(validatePostalCode("CA", "1234")).toBe(false);
    expect(validatePostalCode("ZZ")).toBe(true);
  });
  it("provides independent generic territory selections", () => {
    expect(getGeoTerritory().states).toEqual([]);
    expect(getGeoTerritory("zz")).toMatchObject({
      code: "ZZ",
      name: "ZZ",
      nameAr: "ZZ",
      postalCodeRequired: false,
    });
    expect(getGeoTerritory("zz").states).not.toBe(getGeoTerritory("zz").states);
  });
  it("preserves Arabic text, leading zeros and field order while omitting empty values", () => {
    expect(
      formatInternationalAddress({
        street: "  شارع ١ ",
        district: " ",
        city: "القاهرة",
        postalCode: " 01234 ",
        countryName: "مصر",
      }),
    ).toBe("شارع ١, القاهرة, 01234, مصر");
    expect(formatInternationalAddress({})).toBe("");
  });
});
