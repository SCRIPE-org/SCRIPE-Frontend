import { useEffect, useReducer } from "react";
import { parseUtcDate } from "@core/common/utils";
import type { ApiKeyStatus } from "../../domain/entities/ApiKeyLifecycle";

type ExpiringKey = {
  readonly expiresAt?: string | null;
  readonly revokedAt?: string | null;
  readonly status: ApiKeyStatus;
};

// The browser accepts a signed 32-bit delay. Longer durations need a second wake-up.
const maxTimerDelay = 2_147_483_647;

/** Re-evaluate the visible page at its nearest deadline, without polling or changing cached keys. */
export function useApiKeyExpiryRefresh(keys: readonly ExpiringKey[]) {
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  let deadline = Infinity;
  for (const key of keys) {
    // Activity can be unknown while a visible expiry still determines the next status.
    if (key.revokedAt === null && key.expiresAt && key.status !== "expired") {
      const expiry = parseUtcDate(key.expiresAt);
      if (expiry) deadline = Math.min(deadline, expiry.getTime());
    }
  }

  useEffect(() => {
    if (!Number.isFinite(deadline)) return;
    let timer: number;
    function schedule() {
      window.clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining <= 0) refresh();
      else timer = window.setTimeout(schedule, Math.min(remaining, maxTimerDelay));
    }

    schedule();
    window.addEventListener("focus", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [deadline]);
}
