/**
 * Pure CLDR-aware plural lookup and safe parameter interpolation helpers
 * shared by `I18nProvider`. Matches the repository's existing plural key
 * conventions (`<key>_zero.._other` suffix siblings and nested
 * `{ zero, one, two, few, many, other }` objects) without prototype traversal.
 */

type PluralLanguage = "ar" | "en";

const pluralRulesCache = new Map<PluralLanguage, Intl.PluralRules>();

function getPluralRules(language: PluralLanguage): Intl.PluralRules {
  const existing = pluralRulesCache.get(language);
  if (existing) return existing;
  const rules = new Intl.PluralRules(language === "ar" ? "ar" : "en");
  pluralRulesCache.set(language, rules);
  return rules;
}

function hasOwnRecordProperty(value: unknown, key: string): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.prototype.hasOwnProperty.call(value, key)
  );
}

function getPluralCandidateForms(count: number, language: PluralLanguage): string[] {
  const category = getPluralRules(language).select(count);
  const ordered = count === 0 ? ["zero", category, "other"] : [category, "other"];
  return ordered.filter((form, index) => ordered.indexOf(form) === index);
}

/**
 * Interpolates `{{param}}` and `{param}` placeholders in a single pass using
 * own properties on `params` to avoid prototype property leakage.
 */
export function interpolateI18nParams(template: string, params?: Record<string, unknown>): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, doubleKey, singleKey) => {
    const paramKey = doubleKey ?? singleKey;
    return Object.prototype.hasOwnProperty.call(params, paramKey) && params[paramKey] !== undefined
      ? String(params[paramKey])
      : match;
  });
}

/**
 * Resolves a dot-delimited translation key from `dictionary`.
 * When `params.count` is a finite number, checks CLDR plural forms
 * (`<key>_<form>` siblings first, then exact string leaf, then nested
 * `<key>.<form>` entries) with `zero` prioritized when `count === 0` and
 * `other` as the fallback category.
 */
export function resolveI18nEntry(
  dictionary: Record<string, unknown>,
  key: string,
  language: PluralLanguage,
  params?: Record<string, unknown>,
): string | null {
  if (!key) return null;
  const segments = key.split(".");
  let parent: unknown = dictionary;

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]!;
    if (hasOwnRecordProperty(parent, seg)) {
      parent = parent[seg];
    } else {
      return null;
    }
  }

  const leaf = segments[segments.length - 1] ?? "";
  const hasNumericCount = typeof params?.count === "number" && Number.isFinite(params.count);

  if (hasNumericCount) {
    const candidates = getPluralCandidateForms(params.count as number, language);
    for (const form of candidates) {
      const siblingKey = `${leaf}_${form}`;
      if (hasOwnRecordProperty(parent, siblingKey)) {
        const candidate = parent[siblingKey];
        if (typeof candidate === "string") return candidate;
      }
    }

    if (hasOwnRecordProperty(parent, leaf)) {
      const exact = parent[leaf];
      if (typeof exact === "string") return exact;
      for (const form of candidates) {
        if (hasOwnRecordProperty(exact, form)) {
          const nested = exact[form];
          if (typeof nested === "string") return nested;
        }
      }
    }
    return null;
  }

  if (hasOwnRecordProperty(parent, leaf)) {
    const exact = parent[leaf];
    if (typeof exact === "string") return exact;
  }
  return null;
}
