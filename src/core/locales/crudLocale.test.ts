import { describe, it, expect } from "vitest";
import { en } from "./en";
import { ar } from "./ar";

function flattenLeafEntries(obj: Record<string, unknown>, prefix = ""): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      entries.push(...flattenLeafEntries(value as Record<string, unknown>, fullKey));
    } else {
      entries.push([fullKey, String(value ?? "")]);
    }
  }
  return entries;
}

function extractPlaceholders(str: string): string[] {
  return Array.from(str.matchAll(/\{\{?(\w+)\}?\}/g))
    .map((m) => m[1])
    .sort();
}

describe("core crud locale parity", () => {
  const enCrud = (en as unknown as Record<string, Record<string, unknown>>).crud;
  const arCrud = (ar as unknown as Record<string, Record<string, unknown>>).crud;

  it("maintains exact EN/AR key parity across the crud namespace", () => {
    const enEntries = flattenLeafEntries(enCrud);
    const arEntries = flattenLeafEntries(arCrud);

    expect(arEntries.map(([k]) => k).sort()).toEqual(enEntries.map(([k]) => k).sort());
  });

  it("keeps all crud strings non-empty, placeholder-consistent, and free of double-plus prefixes", () => {
    const enMap = new Map(flattenLeafEntries(enCrud));
    const arMap = new Map(flattenLeafEntries(arCrud));

    for (const [key, enValue] of enMap.entries()) {
      const arValue = arMap.get(key);
      expect(enValue.trim().length, `en.crud.${key}`).toBeGreaterThan(0);
      expect(arValue?.trim().length ?? 0, `ar.crud.${key}`).toBeGreaterThan(0);
      const enPlaceholders = extractPlaceholders(enValue);
      const arPlaceholders = extractPlaceholders(arValue ?? "");
      // Arabic CLDR zero, one, and dual (two) forms may express quantity lexically without `{count}`.
      const isLexicalArabicPlural = /_(zero|one|two)$/.test(key);
      const expectedArPlaceholders =
        isLexicalArabicPlural && !arPlaceholders.includes("count")
          ? enPlaceholders.filter((name) => name !== "count")
          : enPlaceholders;
      expect(arPlaceholders, `placeholders:${key}`).toEqual(expectedArPlaceholders);
      expect(enValue.startsWith("+ "), `double-plus en.crud.${key}`).toBe(false);
      expect(arValue?.startsWith("+ "), `double-plus ar.crud.${key}`).toBe(false);
    }
  });
});
