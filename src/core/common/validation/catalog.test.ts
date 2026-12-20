import { describe, expect, it } from "vitest";
import {
  VALIDATION_SETS,
  VALIDATION_ERROR_CODES,
  validate,
  isFormValid,
  validateForm,
} from "../validation";
import { LOGIN_FORM } from "./login";
describe("validation catalog", () => {
  it("shares the sign-in rules with the public catalog", () => {
    expect(VALIDATION_SETS.LOGIN_FORM).toBe(LOGIN_FORM);
    for (const identifier of ["player.01", "test@example.org"]) {
      expect(isFormValid(validateForm({ identifier, password: "sample" }, LOGIN_FORM))).toBe(true);
    }
    const result = validateForm({ identifier: "bad@", password: "" }, LOGIN_FORM);
    expect(result.identifier.errorCode).toBe(VALIDATION_ERROR_CODES.INVALID_FORMAT);
    expect(result.password.isValid).toBe(false);
  });
  it.each(["IMAGE_FILE", "DOCUMENT_FILE"] as const)(
    "returns a validation result for malformed %s values",
    (key) => {
      for (const value of [{}, { type: 42 }, "unknown", null, undefined]) {
        expect(validate(value, VALIDATION_SETS[key]).isValid).toBe(false);
      }
    },
  );
  it("accepts matching file types and rejects mismatches", () => {
    const image = new File(["sample"], "photo.png", { type: "image/png" });
    const document = new File(["sample"], "form.pdf", { type: "application/pdf" });
    expect(validate(image, VALIDATION_SETS.IMAGE_FILE).isValid).toBe(true);
    expect(validate(document, VALIDATION_SETS.DOCUMENT_FILE).isValid).toBe(true);
    expect(validate(document, VALIDATION_SETS.IMAGE_FILE).isValid).toBe(false);
    expect(validate(image, VALIDATION_SETS.DOCUMENT_FILE).isValid).toBe(false);
  });
});
