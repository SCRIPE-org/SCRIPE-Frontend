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

it.each([
  ["en", "/fonts/inter/Inter_18pt-Regular.ttf", "/fonts/cairo/Cairo-Regular.ttf"],
  ["ar", "/fonts/cairo/Cairo-Regular.ttf", "/fonts/inter/Inter_18pt-Regular.ttf"],
])(
  "preloads only the active locale primary font without leaking placeholders (%s)",
  (lang, expectedHref, forbiddenHref) => {
    const request = new Request("http://localhost:3000/login", {
      headers: { cookie: `scr_lang=${lang}` },
    });
    const rendered = renderDocument("__SCRIPE_FONT__|__SCRIPE_FONT_PRELOAD__", request, "nonce");
    expect(rendered).toContain(`href="${expectedHref}"`);
    expect(rendered).toContain('rel="preload" as="font" type="font/ttf"');
    expect(rendered).toContain("crossorigin");
    expect(rendered).not.toContain(forbiddenHref);
    expect(rendered).not.toMatch(/__SCRIPE_[A-Z_]+__/);
  },
);
