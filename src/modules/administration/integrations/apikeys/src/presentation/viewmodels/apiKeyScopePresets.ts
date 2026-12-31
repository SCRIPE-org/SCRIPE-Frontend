/**
 * Pure Scope Preset derivation helpers computed strictly from the live permission catalog.
 *
 * Zero hardcoded permission codes — toggling an individual scope automatically resolves
 * back to `"custom"` when the selection no longer matches a preset.
 */

import type { ApiKeyScopePreset } from "../../domain/entities/ApiKeyMetadata";

const READ_VERB_REGEX = /(?:^|[.:_-])(view|read|list|get|export)(?:$|[.:_-])/i;
const WRITE_VERB_REGEX = /(?:^|[.:_-])(create|update|write|edit|add|upload)(?:$|[.:_-])/i;
const PRIVILEGED_VERB_REGEX =
  /(?:^|[.:_-])(delete|remove|revoke|manage|rotate|admin|super|approve|assign|purge|reset)(?:$|[.:_-])/i;
const INTEGRATIONS_REGEX =
  /(?:^|[.:_-])(integration|integrations|webhook|webhooks|apikey|apikeys|api_key|event|events|sync|connector)(?:$|[.:_-])/i;

function normalizeCodes(codes: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of codes) {
    const code = raw.trim();
    const key = code.toLowerCase();
    if (code && !seen.has(key)) {
      seen.add(key);
      result.push(code);
    }
  }
  return result;
}

export function resolveScopeCodesForPreset(
  preset: ApiKeyScopePreset,
  catalogCodes: readonly string[],
  currentSelection: readonly string[] = [],
): string[] {
  const available = normalizeCodes(catalogCodes);
  if (preset === "custom") return normalizeCodes(currentSelection);

  if (preset === "read_only") {
    return available.filter(
      (code) => READ_VERB_REGEX.test(code) && !PRIVILEGED_VERB_REGEX.test(code),
    );
  }

  if (preset === "standard") {
    return available.filter(
      (code) =>
        (READ_VERB_REGEX.test(code) || WRITE_VERB_REGEX.test(code)) &&
        !PRIVILEGED_VERB_REGEX.test(code),
    );
  }

  // "integrations"
  return available.filter(
    (code) => INTEGRATIONS_REGEX.test(code) && !PRIVILEGED_VERB_REGEX.test(code),
  );
}

function sameScopeSet(left: readonly string[], right: readonly string[]): boolean {
  const a = new Set(left.map((code) => code.trim().toLowerCase()).filter(Boolean));
  const b = new Set(right.map((code) => code.trim().toLowerCase()).filter(Boolean));
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

export function inferScopePreset(
  selectedCodes: readonly string[],
  catalogCodes: readonly string[],
): ApiKeyScopePreset {
  if (!selectedCodes.length || !catalogCodes.length) return "custom";
  for (const candidate of ["read_only", "standard", "integrations"] as const) {
    const presetCodes = resolveScopeCodesForPreset(candidate, catalogCodes);
    if (presetCodes.length > 0 && sameScopeSet(selectedCodes, presetCodes)) {
      return candidate;
    }
  }
  return "custom";
}
