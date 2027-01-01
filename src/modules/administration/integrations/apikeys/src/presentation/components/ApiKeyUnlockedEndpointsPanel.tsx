"use client";

import { useState } from "react";
import { Check, Copy, LockKeyhole, Search, Server } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Input } from "@core/ui/input";
import {
  API_KEY_DEFAULT_ERROR_REFERENCE,
  API_KEY_DEFAULT_OPENAPI_PATH,
  API_KEY_DEFAULT_WHOAMI_PATH,
  buildApiKeyTargetUrl,
  resolveSafeApiBaseUrl,
  resolveSafeApiRelativePath,
  type ApiKeyUnlockedEndpoints,
} from "../../domain/entities/ApiKeyEndpoints";
import { ApiKeyErrorReferenceTable } from "./ApiKeyErrorReferenceTable";

export interface ApiKeyUnlockedEndpointsPanelProps {
  readonly data: ApiKeyUnlockedEndpoints | null;
  readonly isLoading: boolean;
  readonly isUnavailable: boolean;
  readonly isDenied: boolean;
  readonly isScopesRestricted: boolean;
}

function methodVariant(method: string): "secondary" | "outline" | "destructive" {
  const upper = method.toUpperCase();
  if (upper === "DELETE") return "destructive";
  return upper === "POST" || upper === "PUT" || upper === "PATCH" ? "outline" : "secondary";
}

/** Developer discovery panel listing unlocked endpoints, canonical base URL, `whoami`, and errors. */
export function ApiKeyUnlockedEndpointsPanel({
  data,
  isLoading,
  isUnavailable,
  isDenied,
  isScopesRestricted,
}: ApiKeyUnlockedEndpointsPanelProps) {
  const { t, language = "en" } = useI18n();
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<"base" | "whoami" | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  const restricted = isScopesRestricted || Boolean(data?.isScopesRestricted);
  const baseUrl = resolveSafeApiBaseUrl(data?.canonicalApiBaseUrl || import.meta.env?.VITE_API_URL);
  const whoamiPath = resolveSafeApiRelativePath(data?.whoamiPath, API_KEY_DEFAULT_WHOAMI_PATH);
  const whoamiUrl = buildApiKeyTargetUrl(baseUrl, whoamiPath);
  const openApiPath = resolveSafeApiRelativePath(
    data?.openApiSpecPath,
    API_KEY_DEFAULT_OPENAPI_PATH,
  );
  const errorRows = data?.errorReference?.length
    ? data.errorReference
    : API_KEY_DEFAULT_ERROR_REFERENCE;

  const term = query.trim().toLowerCase();
  const allEndpoints = !restricted && data ? data.endpoints : [];
  const filtered = term
    ? allEndpoints.filter(
        (ep) =>
          ep.method.toLowerCase().includes(term) ||
          ep.path.toLowerCase().includes(term) ||
          ep.module.toLowerCase().includes(term) ||
          (ep.requiredScope ?? "").toLowerCase().includes(term) ||
          ep.summary.toLowerCase().includes(term),
      )
    : allEndpoints;

  async function copyValue(value: string, target: "base" | "whoami") {
    try {
      if (!navigator.clipboard?.writeText) return setCopyFailed(true);
      await navigator.clipboard.writeText(value);
      setCopyFailed(false);
      setCopied(target);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-2xl">
      <CardHeader className="flex flex-col gap-3 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 text-start sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0 space-y-0.5 text-start">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
            <Server
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>{t("apikeys.endpoints.title")}</span>
            {!restricted && data && (
              <Badge variant="secondary" className="font-mono text-[11px] font-normal tabular-nums">
                {numbers.format(data.totalUnlockedCount)}
              </Badge>
            )}
          </CardTitle>
          <p className="text-xs text-nx-ink-3">{t("apikeys.endpoints.subtitle")}</p>
        </div>
        {!restricted && allEndpoints.length > 0 && (
          <div className="relative w-full shrink-0 sm:w-72">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-nx-ink-3"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("apikeys.endpoints.searchPlaceholder")}
              aria-label={t("apikeys.endpoints.searchPlaceholder")}
              className="h-8 ps-8 text-xs"
            />
          </div>
        )}
      </CardHeader>

      <CardContent className="grid min-w-0 gap-4 px-4 py-4 sm:px-5">
        <div className="grid min-w-0 gap-2.5 rounded-xl border border-nx-line bg-nx-raised p-3 sm:grid-cols-2">
          {(
            [
              ["base", baseUrl, baseUrl, "baseUrlLabel", "copyBaseUrl"],
              ["whoami", `GET ${whoamiPath}`, whoamiUrl, "whoamiLabel", "copyWhoami"],
            ] as const
          ).map(([id, display, value, labelKey, ariaKey]) => (
            <div key={id} className="flex min-w-0 items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-nx-ink-3">
                  {t(`apikeys.endpoints.${labelKey}`)}
                </div>
                <code dir="ltr" className="block truncate font-mono text-xs text-nx-ink">
                  {display}
                </code>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 shrink-0 gap-1 bg-nx-surface px-2 text-xs"
                aria-label={t(`apikeys.endpoints.${ariaKey}`)}
                onClick={() => void copyValue(value, id)}
              >
                {copied === id ? (
                  <Check
                    className="size-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {t(`apikeys.endpoints.${copied === id ? "copied" : "copy"}`)}
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 border-t border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] pt-2 text-[11px] text-nx-ink-3 sm:col-span-2">
            <span>{t("apikeys.endpoints.openApiLabel")}</span>
            <code dir="ltr" className="font-mono text-nx-ink-2">
              {openApiPath}
            </code>
          </div>
        </div>

        <output aria-live="polite" className={copyFailed ? "text-xs text-nx-danger" : "sr-only"}>
          {copyFailed
            ? t("apikeys.endpoints.copyFailed")
            : copied
              ? t("apikeys.endpoints.copied")
              : ""}
        </output>

        {restricted ? (
          <div className="flex items-center gap-2 rounded-xl border border-nx-line bg-nx-raised px-3 py-3 text-xs text-nx-ink-2">
            <LockKeyhole className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span>{t("apikeys.endpoints.restricted")}</span>
          </div>
        ) : isLoading ? (
          <p className="text-xs text-nx-ink-3">{t("apikeys.endpoints.loading")}</p>
        ) : isUnavailable || isDenied ? (
          <p className="text-xs text-nx-ink-3">{t("apikeys.endpoints.unavailable")}</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-nx-ink-3">
            {t(`apikeys.endpoints.${allEndpoints.length ? "noMatches" : "empty"}`)}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-nx-line">
            <table className="w-full min-w-[36rem] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-nx-line bg-nx-raised text-nx-ink-2">
                  {(["method", "path", "module", "scope"] as const).map((col) => (
                    <th key={col} className="px-3 py-2 text-start font-medium">
                      {t(`apikeys.endpoints.columns.${col}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((ep) => (
                  <tr
                    key={`${ep.method}:${ep.path}`}
                    className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] last:border-b-0"
                  >
                    <td className="px-3 py-2 align-top">
                      <Badge variant={methodVariant(ep.method)} className="font-mono text-[11px]">
                        {ep.method}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <bdi dir="ltr" className="whitespace-nowrap font-mono text-nx-ink">
                        {ep.path}
                      </bdi>
                      {ep.summary && (
                        <div className="mt-0.5 text-[11px] text-nx-ink-3">{ep.summary}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top text-nx-ink-2">{ep.module}</td>
                    <td className="px-3 py-2 align-top">
                      {ep.requiredScope ? (
                        <code
                          dir="ltr"
                          className="whitespace-nowrap font-mono text-[11px] text-nx-ink-2"
                        >
                          {ep.requiredScope}
                        </code>
                      ) : (
                        <span className="text-[11px] text-nx-ink-3">
                          {t("apikeys.endpoints.anyKey")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ApiKeyErrorReferenceTable rows={errorRows} />
      </CardContent>
    </Card>
  );
}
