import { describe, expect, it } from "vitest";
import { interpolateI18nParams, resolveI18nEntry } from "@core/providers/utils/i18n-plural";
import { ar, en } from "../../../locales";
import { apiKeyGuide } from "../apiKeyGuide";

function signature(dictionary: Record<string, unknown>, prefix = "") {
  const keys: Record<string, string[]> = {};
  for (const [name, value] of Object.entries(dictionary)) {
    const path = prefix + name;
    if (typeof value === "string") {
      expect(value.trim(), path).not.toBe("");
      keys[path] = Array.from(value.matchAll(/\{\{?(\w+)\}\}?/g), (match) => match[1]!).sort();
    } else {
      Object.assign(keys, signature(value as Record<string, unknown>, path + "."));
    }
  }
  return keys;
}

describe("API key translations", () => {
  it("keeps every label and interpolation parameter in sync", () => {
    expect(signature(ar)).toEqual(signature(en));
  });

  it.each([
    [1, "1 day", "يوم واحد"],
    [2, "2 days", "يومان"],
    [3, "3 days", "3 أيام"],
    [10, "10 days", "10 أيام"],
    [11, "11 days", "11 يومًا"],
    [30, "30 days", "30 يومًا"],
    [100, "100 days", "100 يوم"],
    [103, "103 days", "103 أيام"],
  ] as const)("uses the locale's plural category for %i days", (count, english, arabic) => {
    for (const [language, dictionary, expected] of [
      ["en", en, english],
      ["ar", ar, arabic],
    ] as const) {
      const label = apiKeyGuide((key, params) => {
        const result = resolveI18nEntry(dictionary, key, language, params);
        return interpolateI18nParams(result ?? "", params);
      });
      expect(label("days", { count, days: String(count) })).toBe(expected);
    }
  });
});
