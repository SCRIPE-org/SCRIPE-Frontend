import { describe, expect, it } from "vitest";
import { encodeCustomFieldName as custom } from "./customFieldsExtension";
import { prepareCrudSubmission } from "./prepareCrudSubmission";

describe("prepareCrudSubmission", () => {
  it("keeps overlapping entity and custom keys distinct and preserves Arabic content", () => {
    const data = Object.freeze({
      name: "Academy",
      [custom("name")]: "أكاديمية",
      [custom("عدد")]: 0,
      active: false,
    });
    expect(prepareCrudSubmission(data, () => false)).toEqual({
      entityData: { name: "Academy", active: false },
      customFieldValues: { name: "أكاديمية", عدد: 0 },
    });
  });
  it("drops restricted and masked entries from both payloads", () => {
    const data = {
      secret: 1,
      [custom("secret")]: 2,
      fee: "***",
      [custom("phone")]: "***",
      note: "a***",
    };
    expect(prepareCrudSubmission(data, (key) => key === "secret")).toEqual({
      entityData: { note: "a***" },
      customFieldValues: {},
    });
  });
  it("keeps the entity value when only its namesake custom field is restricted", () => {
    const data = { name: "Academy", [custom("name")]: "hidden", [custom("size")]: 0 };
    expect(prepareCrudSubmission(data, (key) => key === "cf:name")).toEqual({
      entityData: { name: "Academy" },
      customFieldValues: { name: "hidden", size: 0 },
    });
    expect(prepareCrudSubmission(data, (key) => key === "cf:name", true)).toEqual({
      entityData: { name: "Academy" },
      customFieldValues: { size: 0 },
    });
  });
  it("only converts custom field clears to null", () => {
    const data = {
      name: "",
      [custom("name")]: "",
      [custom("enabled")]: false,
      [custom("count")]: null,
    };
    expect(prepareCrudSubmission(data, () => false)).toEqual({
      entityData: { name: "" },
      customFieldValues: { name: null, enabled: false, count: null },
    });
  });
});
