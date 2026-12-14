"use client";

import { useI18n } from "@core/providers/i18n-provider";

/** Route-group fallback for the (auth) surfaces — the Relay vault stage
 * with a calm three-dot pulse, matching LoginView's own hydration gate so an
 * auth page never falls through to a plain white/blank flash while loading. */
export default function AuthLoading() {
  const { t } = useI18n();
  const loadingLabel = t("common.loading", { defaultValue: "Loading..." });

  return (
    <output
      aria-live="polite"
      aria-busy="true"
      aria-label={loadingLabel}
      className="scripe-auth-stage flex min-h-[100dvh] w-full items-center justify-center"
    >
      <span className="sr-only">{loadingLabel}</span>
      <span className="flex gap-1.5" aria-hidden="true">
        <span
          className="h-2 w-2 animate-pulse motion-reduce:animate-none rounded-full"
          style={{ background: "var(--scripe-signal, #C6FF00)", animationDelay: "0ms" }}
        />
        <span
          className="h-2 w-2 animate-pulse motion-reduce:animate-none rounded-full"
          style={{ background: "var(--scripe-signal, #C6FF00)", animationDelay: "150ms" }}
        />
        <span
          className="h-2 w-2 animate-pulse motion-reduce:animate-none rounded-full"
          style={{ background: "var(--scripe-signal, #C6FF00)", animationDelay: "300ms" }}
        />
      </span>
    </output>
  );
}
