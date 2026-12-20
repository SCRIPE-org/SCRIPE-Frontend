import { secureTokenService } from "@core/common/secure-token-service";
import { authBroadcast } from "@core/common/broadcast-auth";

interface RetryState {
  scopeKey: string;
  token: string | null;
  originInstanceId: string | null;
  count: number;
}
export function emptyRetry(): RetryState {
  return { scopeKey: "", token: null, originInstanceId: null, count: 0 };
}
/** A changed owner, token or origin starts a fresh retry budget. */
export function registerSupersededAttempt(
  supersededRetryRef: React.RefObject<RetryState>,
  scopeKey: string,
) {
  const activeNow =
    typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : null;
  const originInstanceNow = authBroadcast.readOriginSessionInstanceId?.() ?? null;
  const sameUnchanged =
    supersededRetryRef.current.scopeKey === scopeKey &&
    supersededRetryRef.current.token === activeNow &&
    supersededRetryRef.current.originInstanceId === originInstanceNow;
  const nextCount = sameUnchanged ? supersededRetryRef.current.count + 1 : 1;
  supersededRetryRef.current = {
    scopeKey: scopeKey,
    token: activeNow,
    originInstanceId: originInstanceNow,
    count: nextCount,
  };

  return nextCount;
}
