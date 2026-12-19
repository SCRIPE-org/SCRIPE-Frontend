import { afterEach, expect, it, vi } from "vitest";
import { renderDocument } from "./document";

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["", "legacy", "legacy:false"],
  ["", "invalid", "adaptive:false"],
  ["yes", "adaptive", "legacy:true"],
])("renders the hub preference before hydration (%s, %s)", (flag, mode, expected) => {
  vi.stubEnv("SCRIPE_HUB_KILL_SWITCH", flag);
  const request = new Request("http://localhost:3000/hub", {
    headers: { cookie: "scr_hub_mode=" + mode },
  });
  expect(renderDocument("__SCRIPE_HUB__:__SCRIPE_HUB_KILL_SWITCH__", request, "nonce")).toBe(
    expected,
  );
});
