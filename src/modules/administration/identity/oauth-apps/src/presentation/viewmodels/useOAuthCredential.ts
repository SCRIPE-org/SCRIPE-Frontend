"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { useI18n } from "@core/providers/i18n-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { identityContainer } from "@modules/identity/di";

interface IssuedCredential {
  id?: string;
  clientId: string;
  secret: string;
}

function isSudoCancelledError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /sudo verification was cancelled|sudo session (locked|reset)/i.test(error.message)
  );
}

/** Keep issuance responses out of the query and mutation caches, including on errors. */
export function useOAuthCredential(appId: string | undefined, refresh: () => void) {
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const { t } = useI18n();
  const { success, error } = useEnhancedToast();

  const [owner, setOwner] = useState({ tenantScope, epoch, isScopeReady, appId });
  const [generatedSecret, setSecret] = useState<IssuedCredential | null>(null);
  const [pending, setPending] = useState<{ id?: string } | null>(null);
  const live = useRef<typeof owner | null>(null);
  const locked = useRef(false);
  const activeReveal = useRef<IssuedCredential | null>(null);

  // Discard the reveal before rendering a different scope or record.
  if (
    owner.tenantScope !== tenantScope ||
    owner.epoch !== epoch ||
    owner.isScopeReady !== isScopeReady ||
    owner.appId !== appId
  ) {
    setOwner({ tenantScope, epoch, isScopeReady, appId });
    setSecret(null);
    setPending(null);
  }

  useLayoutEffect(() => {
    live.current = owner;
    locked.current = false;
    return () => {
      live.current = null;
      activeReveal.current = null;
    };
  }, [owner]);

  function current() {
    return isScopeReady && live.current === owner && !isContextEpochStale(epoch);
  }

  function clearGeneratedSecret() {
    if (!current() || !generatedSecret || activeReveal.current !== generatedSecret) return false;
    activeReveal.current = null;
    locked.current = false;
    setSecret(null);
    return true;
  }

  async function issue<T>(
    id: string | undefined,
    request: () => Promise<T>,
    reveal: (value: T) => IssuedCredential | null | undefined,
  ) {
    if (!current() || locked.current) return;
    locked.current = true;
    setPending({ id });
    function unconfirmed() {
      error({ title: t("common.error"), description: t("oauthApps.issuanceUnconfirmed") });
    }
    let issued = false;
    try {
      const result = await request();
      if (!current()) return;
      const credential = reveal(result);
      if (credential === undefined) {
        unconfirmed();
        return;
      }
      issued = credential !== null;
      activeReveal.current = credential;
      setSecret(credential);
      refresh();
    } catch (cause) {
      if (current() && !isSudoCancelledError(cause)) unconfirmed();
    } finally {
      if (live.current === owner) {
        locked.current = issued;
        setPending(null);
      }
    }
  }

  function rotate(id: string) {
    void issue(
      id,
      () => identityContainer.oauthAppRepository.regenerateSecret(id),
      (result) => {
        if (!result.clientId?.trim() || !result.newClientSecret?.trim()) return undefined;
        success({
          title: t("oauthApps.secretRegenerated"),
          description: t("oauthApps.secretRegeneratedDesc"),
        });
        return { clientId: result.clientId, secret: result.newClientSecret };
      },
    );
  }

  return { generatedSecret, clearGeneratedSecret, pending, issue, rotate };
}
