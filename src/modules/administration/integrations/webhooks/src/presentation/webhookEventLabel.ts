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
