import { extractPermissionResource } from "@core/common/types/permissions";
import type { PermissionCatalogItem } from "@core/hooks/use-permission-catalog";
import type { FieldOption } from "@core/ui/forms/form-field-types";

export function scopeTokens(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function matchesScope(terms: string[], fields: (string | undefined)[]) {
  if (!terms.length) return true;
  const text = scopeTokens(fields.join(" ")).join(" ");
  return terms.every((token) => text.includes(token));
}

export function permissionNames(item?: PermissionCatalogItem) {
  return [
    item?.nameAr,
    item?.displayNameAr,
    item?.nameEn,
    item?.displayNameEn,
    item?.module,
    item?.resource,
  ];
}

export type ScopeOption = FieldOption & { description?: string };

export function scopeResource(code: string, option?: ScopeOption, item?: PermissionCatalogItem) {
  const resource = extractPermissionResource(code, item?.resource);
  return (
    option?.groupKey || (resource !== code ? resource : item?.resource || item?.module?.trim())
  );
}

export interface ScopeGroup {
  key: string;
  title: string;
  resource?: string;
  module?: string;
  total: number;
  count: number;
  matches: string[];
}

/** Group only for display. The catalog code is always the exact value selected and sent. */
export function groupScopes(
  catalog: Map<string, ScopeOption>,
  permissions: readonly PermissionCatalogItem[],
  chosen: Set<string>,
  query: string,
  chosenOnly: boolean,
  other: string,
  unavailable: string,
  t: (key: string) => string,
) {
  const lookup = new Map(permissions.map((item) => [item.code, item]));
  const groups = new Map<string, ScopeGroup>();
  const terms = scopeTokens(query);
  const withdrawn = [...chosen].filter((code) => !catalog.has(code));
  for (const code of [...withdrawn, ...catalog.keys()]) {
    const option = catalog.get(code);
    const item = lookup.get(code);
    const module = item?.module?.trim();
    const canonical = scopeResource(code, option, item);
    const key = option ? JSON.stringify([module, canonical]) : "withdrawn";
    let group = groups.get(key);
    if (!group) {
      let title = other;
      if (!option) title = unavailable;
      else if (option.groupLabel) {
        const lower = option.groupLabel.trim().toLowerCase();
        const localKey = "apikeys.flagship.scopeGroups." + lower;
        const localLabel = t(localKey);
        const segmentKey = "nav.routeSegments." + lower;
        const translatedLabel = t(segmentKey);
        title =
          localLabel && localLabel !== localKey
            ? localLabel
            : translatedLabel && translatedLabel !== segmentKey
              ? translatedLabel
              : option.groupLabel;
      } else if (canonical) {
        // The shared navigation dictionary uses the singular segment for the venue workspace.
        const segment =
          canonical.toLowerCase() === "venues" ? "venue" : canonical.trim().toLowerCase();
        const localKey = "apikeys.flagship.scopeGroups." + segment;
        const localLabel = t(localKey);
        const path = "nav.routeSegments." + segment;
        const translated = t(path);
        title =
          localLabel && localLabel !== localKey
            ? localLabel
            : translated && translated !== path
              ? translated
              : canonical;
      }
      group = {
        key,
        title,
        resource: option ? canonical : undefined,
        module,
        total: 0,
        count: 0,
        matches: [],
      };
      groups.set(key, group);
    }
    group.total++;
    if (chosen.has(code)) group.count++;
    if (
      (!chosenOnly || chosen.has(code)) &&
      matchesScope(terms, [
        code,
        option?.label,
        option?.description,
        group.title,
        ...permissionNames(item),
      ])
    ) {
      if (code.toLowerCase() === query.trim().toLowerCase()) group.matches.unshift(code);
      else group.matches.push(code);
    }
  }
  return { groups, withdrawn };
}
