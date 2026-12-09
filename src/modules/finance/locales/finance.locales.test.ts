import { describe, expect, it } from "vitest";
import { en } from "./finance.en";
import { ar } from "./finance.ar";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("Finance locales", () => {
  it("maintains exact 1:1 EN and AR key parity", () => {
    expect(flattenKeys(en)).toEqual(flattenKeys(ar));
  });
});
