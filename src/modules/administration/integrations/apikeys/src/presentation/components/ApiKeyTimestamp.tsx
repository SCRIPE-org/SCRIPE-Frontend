"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseUtcDate, resolveIntlLocale } from "@core/common/utils";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useI18n } from "@core/providers/i18n-provider";
import { getBrowserLocalTimeZoneId, isValidTimeZoneId } from "@core/utils/timezone";

function readPreference() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.PREF_TIMEZONE)?.trim() || null;
  } catch {
    return null;
  }
}

function subscribe(refresh: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEYS.PREF_TIMEZONE) refresh();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

/** Resolve the workstation's context-cleared preference once per view, never for expiry checks. */
export function useApiKeyTimeFormat() {
  const { language } = useI18n();
  const preference = useSyncExternalStore(subscribe, readPreference, () => null);
  return useMemo(() => {
    const browser = getBrowserLocalTimeZoneId();
    const timeZone =
      preference && isValidTimeZoneId(preference)
        ? preference
        : isValidTimeZoneId(browser)
          ? browser
          : "UTC";
    // The shared personal-feed formatter uses the runtime locale. Here both
    // date and clock follow the active SCRIPE language, including Arabic digits policy.
    const locale = resolveIntlLocale(language);
    return {
      timeZone,
      date: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: "medium" }),
      clock: new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        timeZoneName: "shortOffset",
      }),
    };
  }, [language, preference]);
}

interface ApiKeyTimestampProps {
  value: string | Date | null | undefined;
  format: ReturnType<typeof useApiKeyTimeFormat>;
}

/** A local instant with its per-instant offset, including both sides of a repeated DST hour. */
export function ApiKeyTimestamp({ value, format }: ApiKeyTimestampProps) {
  const instant = parseUtcDate(value);
  if (!instant) return <>—</>;

  const iso = instant.toISOString();
  const date = format.date.format(instant);
  const clock = format.clock.format(instant);
  const exact = `${format.timeZone} · ${iso}`;
  return (
    <time
      dateTime={iso}
      title={exact}
      aria-label={`${date} ${clock} · ${exact}`}
      className="inline-flex max-w-full flex-col text-start tabular-nums"
    >
      <bdi>{date}</bdi>
      <bdi className="text-xs font-normal text-nx-ink-2">{clock}</bdi>
    </time>
  );
}
