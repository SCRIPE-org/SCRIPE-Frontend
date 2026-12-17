import { describe, it, expect } from "vitest";
import { isCommandSearchShortcut } from "../keyboard-shortcuts";

describe("isCommandSearchShortcut", () => {
  it("matches physical KeyK on Latin and Arabic keyboard layouts", () => {
    expect(
      isCommandSearchShortcut({
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        code: "KeyK",
        key: "k",
      }),
    ).toBe(true);

    expect(
      isCommandSearchShortcut({
        ctrlKey: false,
        metaKey: true,
        altKey: false,
        code: "KeyK",
        key: "ن",
      }),
    ).toBe(true);
  });

  it("supports synthetic jsdom events lacking event.code", () => {
    expect(
      isCommandSearchShortcut({
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        code: "",
        key: "k",
      }),
    ).toBe(true);
  });

  it("rejects AltGr chords, unmodified KeyK, and non-K keys", () => {
    expect(
      isCommandSearchShortcut({
        ctrlKey: true,
        metaKey: false,
        altKey: true,
        code: "KeyK",
        key: "k",
      }),
    ).toBe(false);

    expect(
      isCommandSearchShortcut({
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        code: "KeyK",
        key: "k",
      }),
    ).toBe(false);

    expect(
      isCommandSearchShortcut({
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        code: "KeyJ",
        key: "j",
      }),
    ).toBe(false);
  });
});
