import { parseCookie } from "cookie";
import {
  HUB_MODE_COOKIE_NAME,
  isHubKillSwitchEnvEnabled,
  parseHubKind,
  resolveRuntimeHub,
} from "../src/core/ui/layout/shared/hub-switch-config.ts";
import { STORAGE_KEYS } from "../src/core/config/storage-keys.ts";
import {
  isShellKillSwitchEnvEnabled,
  parseShellKind,
  resolveRuntimeShell,
  SHELL_MODE_COOKIE_NAME,
} from "../src/core/ui/layout/shared/shell-switch-config.ts";

/** Substitute only normalized, allowlisted values into the trusted HTML template. */
export function renderDocument(template: string, request: Request, nonce: string) {
  const cookies = parseCookie(request.headers.get("cookie") ?? "");
  const hubKill = isHubKillSwitchEnvEnabled(process.env.SCRIPE_HUB_KILL_SWITCH);
  const hub = resolveRuntimeHub({
    killSwitchActive: hubKill,
    preference: parseHubKind(cookies[HUB_MODE_COOKIE_NAME]),
  });
  const language = cookies[STORAGE_KEYS.LANGUAGE] === "ar" ? "ar" : "en";
  const killSwitchActive = isShellKillSwitchEnvEnabled(process.env.SCRIPE_SHELL_KILL_SWITCH);
  const shell = resolveRuntimeShell({
    killSwitchActive,
    preference: parseShellKind(cookies[SHELL_MODE_COOKIE_NAME]),
  });
  const country = request.headers.get("cf-ipcountry")?.toUpperCase() ?? "";
  const preloadHref =
    language === "ar" ? "/fonts/cairo/Cairo-Regular.ttf" : "/fonts/inter/Inter_18pt-Regular.ttf";
  const fontPreloadTag = `<link rel="preload" as="font" type="font/ttf" href="${preloadHref}" crossorigin />`;
  return template
    .replaceAll("__SCRIPE_HUB__", hub)
    .replaceAll("__SCRIPE_HUB_KILL_SWITCH__", String(hubKill))
    .replaceAll("__SCRIPE_NONCE__", nonce)
    .replaceAll("__SCRIPE_LANG__", language)
    .replaceAll("__SCRIPE_DIR__", language === "ar" ? "rtl" : "ltr")
    .replaceAll("__SCRIPE_FONT__", language === "ar" ? "font-arabic" : "font-english")
    .replaceAll("__SCRIPE_FONT_PRELOAD__", fontPreloadTag)
    .replaceAll("__SCRIPE_SHELL__", shell)
    .replaceAll("__SCRIPE_KILL_SWITCH__", String(killSwitchActive))
    .replaceAll("__SCRIPE_COUNTRY__", /^[A-Z]{2}$/.test(country) ? country : "");
}
