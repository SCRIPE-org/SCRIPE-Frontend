import { describe, expect, it } from "vitest";
import { resolveSportsDialogEmptyKey } from "./AcademySportsSetupView";

describe("resolveSportsDialogEmptyKey", () => {
  it("distinguishes an empty canonical registry from an all-enabled tenant catalog", () => {
    expect(resolveSportsDialogEmptyKey(0, 0, 0, false)).toBe(
      "academy.sportsSetup.dialog.canonicalUnavailable",
    );
    expect(resolveSportsDialogEmptyKey(10, 10, 0, false)).toBe(
      "academy.sportsSetup.dialog.allEnabled",
    );
  });

  it("distinguishes no search matches from a configuration problem", () => {
    expect(resolveSportsDialogEmptyKey(10, 0, 0, true)).toBe(
      "academy.sportsSetup.dialog.noMatches",
    );
    expect(resolveSportsDialogEmptyKey(10, 7, 4, true)).toBeNull();
  });
});
