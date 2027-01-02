import { describe, expect, it } from "vitest";
import { webhookEventCategoryLabel, webhookEventLabel } from "./webhookEventLabel";
import { ar } from "../../locales/webhooks.ar";
import { en } from "../../locales/webhooks.en";

describe.each([
  ["en", en.webhooks.eventNames],
  ["ar", ar.webhooks.eventNames],
] as const)("%s webhook identity labels", (language, events) => {
  it("identifies the owner of every account action", () => {
    const actions = Object.keys(events.user) as Array<keyof typeof events.user>;
    expect(Object.keys(events.customer_account).sort()).toEqual([...actions].sort());
    for (const action of actions) {
      expect(events.user[action]).toMatch(language === "ar" ? /مستخدم/ : /user/i);
      expect(events.customer_account[action]).toMatch(
        language === "ar" ? /حساب العميل/ : /customer account/i,
      );
      expect(events.customer_account[action]).not.toEqual(events.user[action]);
    }
  });

  it("keeps all five subscription events specific to the customer account", () => {
    const labels = Object.values(events.customer_account_subscription);
    expect(new Set(labels).size).toBe(5);
    for (const label of labels) {
      expect(label).toMatch(language === "ar" ? /حساب العميل/ : /customer account/i);
    }
  });
});

it("shows the exact stored identifier when a historical event cannot be translated", () => {
  expect(webhookEventLabel((key) => key, "retired.created")).toBe("retired.created");
  expect(webhookEventLabel(() => "", "retired.created", "  ")).toBe("retired.created");
});

it("uses the catalog description only if the translated label is missing", () => {
  expect(webhookEventLabel((key) => key, "custom.created", "Custom event")).toBe("Custom event");
  expect(webhookEventLabel(() => "Translated", "custom.created", "Custom event")).toBe(
    "Translated",
  );
});

it("localizes event categories in both EN and AR with raw fallback", () => {
  expect(Object.keys(en.webhooks.eventCategories).sort()).toEqual(
    Object.keys(ar.webhooks.eventCategories).sort(),
  );
  expect(
    webhookEventCategoryLabel(
      (key) =>
        key === "webhooks.eventCategories.tenant" ? ar.webhooks.eventCategories.tenant : key,
      "Tenant",
    ),
  ).toBe("المستأجر");
  expect(webhookEventCategoryLabel((key) => key, "Custom Group")).toBe("Custom Group");
});
