import { describe, it, expect } from "vitest";
import {
  validateEgyptPhone,
  validateEgyptNationalId,
  validatePositiveMonetaryAmount,
  isEgyptianNationality,
  getValidationErrorText,
} from "../egypt-validation";

describe("core/common egypt-validation", () => {
  it("normalizes valid Egyptian mobiles and accepts international E.164", () => {
    expect(validateEgyptPhone("01012345678")).toEqual({
      isValid: true,
      normalized: "+201012345678",
    });
    expect(validateEgyptPhone("+447911123456")).toEqual({
      isValid: true,
      normalized: "+447911123456",
    });
    const invalid = validateEgyptPhone("01312345678");
    expect(invalid.isValid).toBe(false);
    expect(invalid.errorKey).toBe("validation.egyptPhone.egyptMobilePrefix");
    expect(getValidationErrorText(invalid, "ar")).toContain("010");
  });

  it("validates Egyptian 14-digit National IDs with leap-year calendar and governorate checks", () => {
    expect(validateEgyptNationalId("30402290101234", "Egyptian")).toEqual({
      isValid: true,
      normalized: "30402290101234",
    });
    expect(validateEgyptNationalId("29002300101234", "EG").isValid).toBe(false);
    expect(validateEgyptNationalId("ABC-NON-EGY", "British")).toEqual({
      isValid: true,
      normalized: "ABC-NON-EGY",
    });
    expect(isEgyptianNationality("مصرية")).toBe(true);
  });

  it("validates positive monetary amounts cleanly", () => {
    expect(validatePositiveMonetaryAmount("12500.5")).toEqual({
      isValid: true,
      normalized: "12500.5",
    });
    expect(validatePositiveMonetaryAmount(0).isValid).toBe(false);
    expect(validatePositiveMonetaryAmount("10.999").isValid).toBe(false);
  });
});
