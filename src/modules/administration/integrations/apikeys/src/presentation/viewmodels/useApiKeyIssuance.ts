"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { parseUtcDate } from "@core/common/utils";
import { useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { useApiKeyFeedbackTranslation } from "./useApiKeyFeedbackTranslation";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import type { CreateApiKeyResult } from "../../domain/entities/ApiKey";

function isRejected(cause: unknown) {
  return typeof cause === "object" && cause !== null && "status" in cause && cause.status === 422;
}

export class ApiKeyQuotaError extends Error {
  readonly translationKey: "apikeys.quotaExceeded" | "apikeys.quotaUnavailable";

  constructor(key: ApiKeyQuotaError["translationKey"], message: string) {
    super(message);
    this.translationKey = key;
  }
}

// A status alone cannot rule out a completed write with a lost secret.
function matchesFailure(cause: unknown, status: number, code: string) {
  if (
    !cause ||
    typeof cause !== "object" ||
    !("status" in cause) ||
    cause.status !== status ||
    !("details" in cause)
  )
    return false;
  const { details } = cause;
  return (
    typeof details === "object" &&
    details !== null &&
    "statusCode" in details &&
    details.statusCode === status &&
    "errorCode" in details &&
    details.errorCode === code
  );
}

/** Send credential requests directly to the repository. Only the record ID may reach CRUD. */
export function useApiKeyIssuance(allowed: boolean, keyId?: string, expiresAt?: string | null) {
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const client = useQueryClient();
  const t = useApiKeyFeedbackTranslation();
  const { error } = useEnhancedToast();
  const enabled = allowed && isScopeReady;
  const [owner, setOwner] = useState({ tenantScope, epoch, keyId, enabled, expiresAt });
  const [reveal, setReveal] = useState<{ secret: string } | null>(null);
  const [pending, setPending] = useState(false);
  const live = useRef<typeof owner | null>(null);
  const locked = useRef(false);
  // Authorization can change without cancelling an already dispatched rotation.
  // Keep the request separate from the short-lived owner of its one-time reveal.
  const inFlight = useRef<typeof owner | null>(null);
  const visible = useRef<typeof reveal>(null);
  // An incomplete response may still represent a successful credential write.
  // Keep a synchronous fence for repeated events before React renders the warning.
  const [notice, setNotice] = useState<{ kind: "unconfirmed" | "receiptLost" } | null>(null);
  const outstanding = useRef<typeof notice>(null);
  const scopeChanged =
    owner.keyId !== keyId || owner.tenantScope !== tenantScope || owner.epoch !== epoch;

  if (scopeChanged || owner.enabled !== enabled || owner.expiresAt !== expiresAt) {
    setOwner({ tenantScope, epoch, keyId, enabled, expiresAt });
    setReveal(null);
    if (scopeChanged || !keyId) setPending(false);
    if (scopeChanged || (!keyId && !enabled)) setNotice(null);
    else if (keyId && reveal) {
      // Losing a one-time receipt after success must not enable a silent repeat.
      setNotice({ kind: "receiptLost" });
    }
  }

  useLayoutEffect(
    () => () => {
      inFlight.current = null;
    },
    [keyId, tenantScope, epoch],
  );

  useLayoutEffect(() => {
    live.current = owner;
    locked.current = inFlight.current !== null;
    return () => {
      live.current = null;
      visible.current = null;
    };
  }, [owner]);

  useLayoutEffect(() => {
    outstanding.current = notice;
  }, [notice]);

  function current() {
    return enabled && live.current === owner && !isContextEpochStale(epoch);
  }

  function clear() {
    if (!current() || !reveal || visible.current !== reveal) return;
    visible.current = null;
    locked.current = false;
    setReveal(null);
  }

  function refresh() {
    void client.invalidateQueries({ queryKey: ["apikeys"] });
    if (keyId) {
      void client.invalidateQueries({ queryKey: ["apikey-detail", keyId, tenantScope] });
      void client.invalidateQueries({
        queryKey: ["apikey-insights", keyId],
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
      });
    }
  }

  function expired() {
    if (expiresAt == null) return false;
    const expiry = parseUtcDate(expiresAt);
    return !expiry || expiry.getTime() <= Date.now();
  }

  function failure(description: string) {
    error({ title: t("common.error"), description });
    return { message: description };
  }

  function uncertaintyMessage() {
    return keyId ? t("apikeys.rotate.unconfirmed") : t("apikeys.issuanceUnconfirmed");
  }

  function requireReconciliation() {
    const attempt = { kind: "unconfirmed" } as const;
    outstanding.current = attempt;
    setNotice(attempt);
  }

  function unconfirmed() {
    requireReconciliation();
    return failure(uncertaintyMessage());
  }

  function acknowledge() {
    if (!current() || !notice || outstanding.current !== notice) return;
    outstanding.current = null;
    setNotice(null);
  }

  async function issue(request: (idempotencyKey: string) => Promise<CreateApiKeyResult>) {
    if (!current() || locked.current) return;
    if (outstanding.current) {
      return {
        message:
          outstanding.current.kind === "receiptLost"
            ? t("apikeys.rotate.receiptLost")
            : uncertaintyMessage(),
      };
    }
    if (expired()) {
      error({ title: t("common.error"), description: t("apikeys.rotate.rejected") });
      refresh();
      return;
    }
    const idempotencyKey = crypto.randomUUID();
    locked.current = true;
    if (keyId) inFlight.current = owner;
    setPending(true);
    try {
      const result = await request(idempotencyKey);
      if (!current()) return;
      if (
        typeof result?.id !== "string" ||
        !result.id.trim() ||
        typeof result.plainTextKey !== "string" ||
        !result.plainTextKey.trim() ||
        expired()
      ) {
        return unconfirmed();
      }
      visible.current = { secret: result.plainTextKey };
      setReveal(visible.current);
      return { id: result.id };
    } catch (cause) {
      if (!current()) return;
      if (keyId && matchesFailure(cause, 409, "ENTITY_CONCURRENCY_CONFLICT"))
        return failure(t("apikeys.rotate.changed"));
      if (!keyId) {
        const key = matchesFailure(cause, 422, "ApiKey.QuotaExceeded")
          ? "apikeys.quotaExceeded"
          : matchesFailure(cause, 503, "ApiKey.QuotaUnavailable")
            ? "apikeys.quotaUnavailable"
            : null;
        if (key) return new ApiKeyQuotaError(key, failure(t(key)).message);
      }
      if (isRejected(cause)) {
        return failure(keyId ? t("apikeys.rotate.rejected") : t("apikeys.createRejected"));
      }
      return unconfirmed();
    } finally {
      const sameRotation = inFlight.current === owner;
      if (sameRotation) inFlight.current = null;
      if (current()) {
        locked.current = visible.current !== null;
        setPending(false);
        refresh();
      } else if (sameRotation && live.current && !isContextEpochStale(epoch)) {
        // The result belongs to a discarded permission context. Never reveal it
        // or automatically repeat the POST, even when access has returned.
        locked.current = false;
        setPending(false);
        requireReconciliation();
        refresh();
      }
    }
  }

  // Imperative form events may arrive before the pending state has rendered.
  function isLocked() {
    return locked.current;
  }

  return {
    issue,
    pending,
    unconfirmed: notice?.kind === "unconfirmed",
    receiptLost: notice?.kind === "receiptLost",
    acknowledge,
    secret: reveal?.secret ?? null,
    clear,
    owner,
    current,
    isLocked,
  };
}
