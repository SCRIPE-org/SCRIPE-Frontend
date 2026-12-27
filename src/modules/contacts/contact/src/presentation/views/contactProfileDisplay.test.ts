import { expect, it } from "vitest";
import { resolveIntlLocale } from "@core/common/utils";
import { otherContactId, profileDate } from "./contactProfileDisplay";
it("links the counterparty for either direction of representation", () => {
  expect(otherContactId("org", "person", "org")).toBe("person");
  expect(otherContactId("org", "org", "person")).toBe("person");
});
it.each(["en", "ar"])("keeps calendar birth dates in %s independent of local time", (lang) => {
  const expected = new Intl.DateTimeFormat(resolveIntlLocale(lang), {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(2024, 1, 29));
  expect(profileDate("2024-02-29", lang)).toBe(expected);
  expect(profileDate("unknown", lang)).toBe("unknown");
  expect(profileDate(undefined, lang)).toBe("\u2014");
});
