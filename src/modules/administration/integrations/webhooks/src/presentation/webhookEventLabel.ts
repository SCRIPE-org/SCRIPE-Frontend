/** Preserve the original identifier when an event has no known translation. */
export function webhookEventLabel(
  t: (key: string, params?: Record<string, string | number>) => string,
  event: string,
  description?: string | null,
): string {
  const key = `webhooks.eventNames.${event}`;
  const fallback = description?.trim() || event;
  const label = t(key, { defaultValue: fallback });
  return label && label !== key ? label : fallback;
}

/** Localize an event category header while falling back to the raw category key. */
export function webhookEventCategoryLabel(
  t: (key: string, params?: Record<string, string | number>) => string,
  category: string,
): string {
  const normalized = category
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const key = `webhooks.eventCategories.${normalized}`;
  const label = t(key, { defaultValue: category });
  return label && label !== key ? label : category;
}
