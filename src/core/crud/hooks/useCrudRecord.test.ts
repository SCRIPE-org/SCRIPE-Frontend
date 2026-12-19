import { describe, it, expect } from "vitest";
import { getCrudRecordTitle } from "./useCrudRecord";

describe("record heading", () => {
  it("preserves title override precedence and falls back to the screen for a closed drawer", () => {
    const config = {
      titleKey: "clubs",
      subtitleKey: "subtitle",
      columns: [],
      getItemDisplayName: () => "display",
      detailDrawerTitle: () => "configured",
    };
    const row = { id: 0, name: "نادي" };
    expect(getCrudRecordTitle({ config, detailDrawerTitle: () => "direct" }, row, "Clubs")).toBe(
      "direct",
    );
    expect(getCrudRecordTitle({ config }, row, "Clubs")).toBe("configured");
    expect(
      getCrudRecordTitle({ config: { ...config, detailDrawerTitle: undefined } }, row, "Clubs"),
    ).toBe("display");
    expect(getCrudRecordTitle({}, row, "Clubs")).toBe("نادي");
    expect(getCrudRecordTitle({}, { id: 0 }, "Clubs")).toBe("0");
    expect(getCrudRecordTitle({}, null, "Clubs")).toBe("Clubs");
  });
});
