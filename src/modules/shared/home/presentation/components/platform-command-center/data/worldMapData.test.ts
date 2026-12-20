import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useMapData } from "../activity-map/useMapData";
import type { RegionNodeInfo } from "../activity-map/types";
import { COUNTRIES_DATA } from "./worldMapData";

describe("command center country map", () => {
  it("provides unique named shapes with empty telemetry", () => {
    expect(new Set(COUNTRIES_DATA.map((c) => c.name)).size).toBe(COUNTRIES_DATA.length);
    for (const c of COUNTRIES_DATA) {
      expect(c).toMatchObject({
        className: "country",
        requests: 0,
        signins: 0,
        events: 0,
        errors: 0,
      });
      expect(c.d.length).toBeGreaterThan(0);
      const bounds = c.bbox.split(",");
      expect(bounds).toHaveLength(4);
      expect(bounds.every((v) => v.trim() !== "" && Number.isFinite(Number(v)))).toBe(true);
    }
  });
  it("drops previous tenant labels and host styling when the region list changes", () => {
    const regions: RegionNodeInfo[] = [
      { countryName: "egypt", isHost: true, tenantCount: 1, tenantNames: ["مصر"] },
    ];
    const { result, rerender } = renderHook((nodes: RegionNodeInfo[]) => useMapData(nodes), {
      initialProps: regions,
    });
    expect(result.current.activeCountries[0]).toMatchObject({
      name: "Egypt",
      tenantNames: ["مصر"],
    });
    expect(result.current.countryStyles.get("Egypt")?.isHost).toBe(true);
    rerender([]);
    expect(result.current.activeCountries).toEqual([]);
    expect(result.current.enrichedCountries.find((c) => c.name === "Egypt")).toMatchObject({
      tenantNames: [],
      tenantCount: 0,
      isHost: false,
    });
    expect(result.current.countryStyles.get("Egypt")?.isHost).toBe(false);
    expect(COUNTRIES_DATA.find((c) => c.name === "Egypt")).not.toHaveProperty("tenantNames");
  });
});
