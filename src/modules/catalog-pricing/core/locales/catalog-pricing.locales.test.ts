import { describe, expect, it } from "vitest";
import { ar, en } from "./index";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      Object.assign(out, flattenKeys(val as Record<string, unknown>, path));
    } else if (typeof val === "string") {
      out[path] = val;
    }
  }
  return out;
}

describe("catalog-pricing locales parity", () => {
  it("keeps exact EN/AR key parity with zero placeholder or leading-plus leaks", () => {
    const enFlat = flattenKeys(en);
    const arFlat = flattenKeys(ar);

    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(arFlat).sort());
    for (const [key, value] of Object.entries(enFlat)) {
      expect(value.trim(), `${key} (en)`).not.toBe("");
      expect(value, `${key} (en)`).not.toMatch(/^\+\s/);
      expect(value, `${key} (en)`).not.toMatch(/\bTBD\b/i);
    }
    for (const [key, value] of Object.entries(arFlat)) {
      expect(value.trim(), `${key} (ar)`).not.toBe("");
      expect(value, `${key} (ar)`).not.toMatch(/^\+\s/);
      expect(value, `${key} (ar)`).not.toMatch(/\bTBD\b/i);
    }
  });
});
