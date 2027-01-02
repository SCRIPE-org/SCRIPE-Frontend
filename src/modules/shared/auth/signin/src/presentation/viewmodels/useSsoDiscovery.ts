"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAuthContainer } from "@modules/auth/di";
import type { SsoDiscoveryResult } from "@modules/auth/core/domain/entities/SsoProvider";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HRD_DEBOUNCE_MS = 400;

const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.uk",
  "outlook.com",
  "hotmail.com",
  "hotmail.co.uk",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "mail.com",
  "yandex.com",
  "zoho.com",
]);

/**
 * Extracts a normalized email domain if `value` is a valid email address.
 */
export function extractEmailDomain(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(trimmed)) return null;
  const parts = trimmed.split("@");
  return parts[1] || null;
}

/**
 * Returns true when `domain` belongs to a known consumer mailbox provider
 * that should never trigger tenant SSO discovery lookups.
 */
export function isConsumerEmailDomain(domain: string): boolean {
  return CONSUMER_EMAIL_DOMAINS.has(domain.trim().toLowerCase());
}

/**
 * ViewModel hook encapsulating SSO domain discovery (`POST /auth/oidc/discover`)
 * so presentation components stay strictly decoupled from `getAuthContainer()`.
 */
export function useSsoDiscovery() {
  const discoverByDomain = useCallback(
    async (domainOrEmail: string): Promise<SsoDiscoveryResult | null> => {
      const repo = getAuthContainer()?.ssoRepository;
      if (!repo?.discoverByDomain) return null;
      return repo.discoverByDomain(domainOrEmail.trim());
    },
    [],
  );

  return { discoverByDomain };
}

export interface UseIdentifierHrdOptions {
  identifier: string;
  isPlatformMode: boolean;
  verifiedDomain?: string | null;
}

/**
 * Debounced identifier-first HRD detection hook.
 * - Skips consumer email domains client-side to protect public-discovery quota.
 * - On tenant hosts (`!isPlatformMode`), only probes when the email domain matches
 *   the host's `verifiedDomain`, preventing cross-tenant policy mismatches.
 */
export function useIdentifierHrd({
  identifier,
  isPlatformMode,
  verifiedDomain = null,
}: UseIdentifierHrdOptions) {
  const { discoverByDomain } = useSsoDiscovery();
  const [detectedSso, setDetectedSso] = useState<SsoDiscoveryResult | null>(null);
  const [overrideDomain, setOverrideDomain] = useState<string | null>(null);
  const lastQueriedDomainRef = useRef<string | null>(null);

  const emailDomain = extractEmailDomain(identifier);
  const normalizedVerifiedDomain = verifiedDomain?.trim().toLowerCase() || null;

  const isEligibleDomain = Boolean(
    emailDomain &&
      !isConsumerEmailDomain(emailDomain) &&
      (isPlatformMode || (normalizedVerifiedDomain && emailDomain === normalizedVerifiedDomain)),
  );

  useEffect(() => {
    if (!emailDomain || !isEligibleDomain) {
      setDetectedSso(null);
      if (!emailDomain) {
        setOverrideDomain(null);
        lastQueriedDomainRef.current = null;
      }
      return;
    }

    if (overrideDomain === emailDomain) {
      setDetectedSso(null);
      return;
    }

    if (lastQueriedDomainRef.current === emailDomain) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      lastQueriedDomainRef.current = emailDomain;

      void discoverByDomain(identifier)
        .then((result) => {
          if (cancelled) return;
          if (result?.found && result.enforced && result.providers.length > 0) {
            setDetectedSso(result);
          } else {
            setDetectedSso(null);
          }
        })
        .catch(() => {
          if (!cancelled) setDetectedSso(null);
        });
    }, HRD_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [emailDomain, isEligibleDomain, identifier, overrideDomain, discoverByDomain]);

  const activeSsoDetection =
    isEligibleDomain &&
    detectedSso &&
    emailDomain &&
    overrideDomain !== emailDomain &&
    detectedSso.domain.toLowerCase() === emailDomain
      ? detectedSso
      : null;

  const overrideWithPassword = useCallback(() => {
    if (activeSsoDetection) {
      setOverrideDomain(activeSsoDetection.domain.toLowerCase());
      setDetectedSso(null);
    }
  }, [activeSsoDetection]);

  return { activeSsoDetection, overrideWithPassword };
}
