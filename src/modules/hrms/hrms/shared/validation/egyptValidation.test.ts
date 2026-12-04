import { describe, it, expect } from "vitest";
import {
  validateHrmsPhone,
  validateHrmsNationalId,
  isEgyptianNationality,
  getValidationErrorText,
} from "./egyptValidation";

describe("validateHrmsPhone", () => {
  it("accepts null, undefined, and empty string as optional", () => {
    expect(validateHrmsPhone(null)).toEqual({ isValid: true, normalized: null });
    expect(validateHrmsPhone(undefined)).toEqual({ isValid: true, normalized: null });
    expect(validateHrmsPhone("")).toEqual({ isValid: true, normalized: null });
  });

  it("rejects whitespace-only phone numbers with localized errors", () => {
    const res = validateHrmsPhone("   ");
    expect(res.isValid).toBe(false);
    expect(getValidationErrorText(res, "en")).toContain("whitespace");
    expect(getValidationErrorText(res, "ar")).toContain("مسافات");
  });

  it("accepts valid 11-digit Egyptian mobile prefixes (010, 011, 012, 015) and normalizes to +20", () => {
    for (const num of ["01012345678", "01198765432", "01234567890", "01555551234"]) {
      const res = validateHrmsPhone(num);
      expect(res.isValid).toBe(true);
      expect(res.normalized).toBe(`+20${num.slice(1)}`);
    }
  });

  it("accepts formatted +20 and 0020 Egyptian mobiles consistently", () => {
    expect(validateHrmsPhone("+20 100 123 4567")).toEqual({
      isValid: true,
      normalized: "+201001234567",
    });
    expect(validateHrmsPhone("+20 0100 123 4567")).toEqual({
      isValid: true,
      normalized: "+201001234567",
    });
    expect(validateHrmsPhone("00201112223334")).toEqual({
      isValid: true,
      normalized: "+201112223334",
    });
  });

  it("rejects 10-digit and 12-digit Egyptian mobile numbers", () => {
    expect(validateHrmsPhone("0101234567").isValid).toBe(false);
    expect(validateHrmsPhone("010123456789").isValid).toBe(false);
    expect(validateHrmsPhone("+20101234567").isValid).toBe(false);
    expect(validateHrmsPhone("+2010123456789").isValid).toBe(false);
  });

  it("rejects invalid Egyptian mobile prefixes (e.g. 013, 019) and letters", () => {
    expect(validateHrmsPhone("01312345678").isValid).toBe(false);
    expect(validateHrmsPhone("01912345678").isValid).toBe(false);
    expect(validateHrmsPhone("010abc45678").isValid).toBe(false);
  });

  it("accepts Egyptian landline formats when allowEgyptianLandline is true (default)", () => {
    expect(validateHrmsPhone("0223456789")).toEqual({
      isValid: true,
      normalized: "+20223456789",
    });
    expect(validateHrmsPhone("034567890")).toEqual({
      isValid: true,
      normalized: "+2034567890",
    });
    expect(validateHrmsPhone("0223456789", { allowEgyptianLandline: false }).isValid).toBe(false);
  });

  it("accepts valid non-Egyptian international E.164 numbers", () => {
    expect(validateHrmsPhone("+447911123456")).toEqual({
      isValid: true,
      normalized: "+447911123456",
    });
    expect(validateHrmsPhone("+966501234567")).toEqual({
      isValid: true,
      normalized: "+966501234567",
    });
  });
});

describe("validateHrmsNationalId", () => {
  it("recognizes Egyptian nationality aliases (EN/AR) and unspecified", () => {
    expect(isEgyptianNationality(null)).toBe(true);
    expect(isEgyptianNationality("Egypt")).toBe(true);
    expect(isEgyptianNationality("Egyptian")).toBe(true);
    expect(isEgyptianNationality("EG")).toBe(true);
    expect(isEgyptianNationality("مصر")).toBe(true);
    expect(isEgyptianNationality("مصري")).toBe(true);
    expect(isEgyptianNationality("Saudi Arabian")).toBe(false);
  });

  it("accepts valid 14-digit Egyptian National IDs preserving leading digits/zeroes in DOB and gov", () => {
    const res = validateHrmsNationalId("29001010101234", "Egyptian");
    expect(res).toEqual({ isValid: true, normalized: "29001010101234" });

    // 2000s leap year (Feb 29, 2004 -> 30402290101234)
    expect(validateHrmsNationalId("30402290101234", "Egyptian")).toEqual({
      isValid: true,
      normalized: "30402290101234",
    });

    // Born abroad governorate code 88
    expect(validateHrmsNationalId("29512318800112", "EG").isValid).toBe(true);
  });

  it("rejects invalid century, impossible calendar DOB, non-leap Feb 29, future DOB, invalid gov code, or wrong length/letters", () => {
    expect(validateHrmsNationalId("19001010101234", "Egyptian").isValid).toBe(false); // century 1
    expect(validateHrmsNationalId("49001010101234", "Egyptian").isValid).toBe(false); // century 4
    expect(validateHrmsNationalId("29013010101234", "Egyptian").isValid).toBe(false); // month 13
    expect(validateHrmsNationalId("29002300101234", "Egyptian").isValid).toBe(false); // Feb 30
    expect(validateHrmsNationalId("29902290101234", "Egyptian").isValid).toBe(false); // 1999 not leap
    expect(validateHrmsNationalId("39901010101234", "Egyptian").isValid).toBe(false); // future 2099
    expect(validateHrmsNationalId("29001019901234", "Egyptian").isValid).toBe(false); // invalid gov 99
    expect(validateHrmsNationalId("2900101010123", "Egyptian").isValid).toBe(false);  // 13 digits
    expect(validateHrmsNationalId("2900101010123A", "Egyptian").isValid).toBe(false); // letter

    const arErr = getValidationErrorText(
      validateHrmsNationalId("29001019901234", "Egyptian"),
      "ar"
    );
    expect(arErr).toContain("محافظة");
  });

  it("bypasses Egyptian 14-digit rule for non-Egyptian nationalities", () => {
    expect(validateHrmsNationalId("AB1234567", "British")).toEqual({
      isValid: true,
      normalized: "AB1234567",
    });
    expect(validateHrmsNationalId("1029384756", "Saudi Arabian")).toEqual({
      isValid: true,
      normalized: "1029384756",
    });
  });
});
