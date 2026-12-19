import { expect, test } from "vitest";
import { en } from "./en";
import { ar } from "./ar";
import { allModulesAr, allModulesEn } from "./module-registry";
import { deepMerge } from "../utils/deep-merge";

function keys(value: unknown, parent = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [parent];
  return Object.entries(value).flatMap(([key, entry]) =>
    keys(entry, parent ? parent + "." + key : key),
  );
}

test("the first-render English and Arabic dictionaries have identical leaf keys", () => {
  const english = new Set(keys(deepMerge({}, en, allModulesEn)));
  const arabic = new Set(keys(deepMerge({}, ar, allModulesAr)));
  console.log("Effective language keys", { en: english.size, ar: arabic.size });
  expect([...english].filter((k) => !arabic.has(k))).toEqual([]);
  expect([...arabic].filter((k) => !english.has(k))).toEqual([]);
});

test("the hub keeps both launchpad and adaptive labels in each language", () => {
  expect(allModulesEn).toMatchObject({
    workspaceHub: {
      launchpad: { quickJumpTitle: "Quick jump pages" },
      hero: { title: "Workspaces" },
    },
  });
  expect(allModulesAr).toMatchObject({
    workspaceHub: {
      launchpad: { quickJumpTitle: expect.stringMatching(/[\u0600-\u06FF]/) },
      hero: { title: "مساحات العمل" },
    },
  });
});
