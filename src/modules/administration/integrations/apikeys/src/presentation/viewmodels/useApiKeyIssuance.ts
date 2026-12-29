"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { useI18n } from "@core/providers/i18n-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import type { CreateApiKeyResult } from "../../domain/entities/ApiKey";

function isRejected(cause: unknown) {
  return typeof cause === "object" && cause !== null && "status" in cause && cause.status === 422;
}

/** Send credential requests directly to the repository. Only the record ID may reach CRUD. */
export function useApiKeyIssuance(allowed: boolean, keyId?: string, expiresAt?: string | null) {
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const client = useQueryClient();
  const { t } = useI18n();
  const { error } = useEnhancedToast();
  const enabled = allowed && isScopeReady;
  const [owner, setOwner] = useState({ tenantScope, epoch, keyId, enabled, expiresAt });
  const [reveal, setReveal] = useState<{ secret: string } | null>(null);
  const [pending, setPending] = useState(false);
  const live = useRef<typeof owner | null>(null);
  const locked = useRef(false);
  const visible = useRef<typeof reveal>(null);

  if (
    owner.keyId !== keyId ||
    owner.tenantScope !== tenantScope ||
    owner.epoch !== epoch ||
    owner.enabled !== enabled ||
    owner.expiresAt !== expiresAt
  ) {
    setOwner({ tenantScope, epoch, keyId, enabled, expiresAt });
    setReveal(null);
    setPending(false);
  }

  useLayoutEffect(() => {
    live.current = owner;
    locked.current = false;
    return () => {
      live.current = null;
      visible.current = null;
    };
  }, [owner]);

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
    if (keyId) void client.invalidateQueries({ queryKey: ["apikey-detail", keyId, tenantScope] });
  }

  function expired() {
    return expiresAt != null && !(Date.parse(expiresAt) > Date.now());
  }

  function failure(description: string) {
    error({ title: t("common.error"), description });
    return { message: description };
  }

  async function issue(request: () => Promise<CreateApiKeyResult>) {
    if (!current() || locked.current) return;
    if (expired()) {
      error({ title: t("common.error"), description: t("apikeys.rotate.rejected") });
      refresh();
      return;
    }
    locked.current = true;
    setPending(true);
    try {
      const result = await request();
      if (!current()) return;
      if (
        typeof result?.id !== "string" ||
        !result.id.trim() ||
        typeof result.plainTextKey !== "string" ||
        !result.plainTextKey.trim() ||
        expired()
      ) {
        return failure(keyId ? t("apikeys.rotate.unconfirmed") : t("apikeys.issuanceUnconfirmed"));
      }
      visible.current = { secret: result.plainTextKey };
      setReveal(visible.current);
      return { id: result.id };
    } catch (cause) {
      if (!current()) return;
      if (isRejected(cause)) {
        return failure(keyId ? t("apikeys.rotate.rejected") : t("apikeys.createRejected"));
      }
      return failure(keyId ? t("apikeys.rotate.unconfirmed") : t("apikeys.issuanceUnconfirmed"));
    } finally {
      if (current()) {
        locked.current = visible.current !== null;
        setPending(false);
        refresh();
      }
    }
  }

  // Imperative form events may arrive before the pending state has rendered.
  function isLocked() {
    return locked.current;
  }

  return { issue, pending, secret: reveal?.secret ?? null, clear, owner, current, isLocked };
}
