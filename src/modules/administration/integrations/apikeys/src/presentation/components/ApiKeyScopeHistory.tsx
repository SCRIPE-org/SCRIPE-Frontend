"use client";

import { History } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { parseUtcDate, resolveIntlLocale } from "@core/common/utils";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "./ApiKeyTimestamp";

const changeFields = ["previousScopes", "newScopes", "changedAt"];

function grants(text: string) {
  return new Set(
    text
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Only show change counts. Historical permission names and actor details stay private. */
export function ApiKeyScopeHistory({ detail }: { detail: ApiKeyDetail }) {
  const restricted = useIsApiKeyFieldRestricted();
  const { t, language } = useI18n();
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const timeFormat = useApiKeyTimeFormat();
  if (
    restricted("scopes") ||
    restricted("scopeChanges") ||
    changeFields.some((field) => restricted(field) || restricted("scopeChanges." + field))
  )
    return null;
  const history = detail.scopeChanges?.filter(
    (event) =>
      parseUtcDate(event.changedAt) &&
      typeof event.previousScopes === "string" &&
      typeof event.newScopes === "string",
  );
  if (!history?.length) return null;
  return (
    <Card className="min-w-0 gap-0">
      <CardHeader className="border-b border-nx-line px-4 py-3 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
          <History
            aria-hidden="true"
            className="size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
          />
          {t("apikeys.scopesPanel.history")}
        </CardTitle>
        <CardDescription className="text-xs">{t("apikeys.guide.storedHint")}</CardDescription>
      </CardHeader>
      <ol className="divide-y divide-nx-line px-4 py-2 sm:px-5">
        {history.map(({ changedAt, previousScopes, newScopes }, index) => {
          const before = grants(previousScopes);
          const after = grants(newScopes);
          const added = [...after].filter((key) => !before.has(key)).length;
          const removed = [...before].filter((key) => !after.has(key)).length;
          return (
            <li
              key={changedAt + "-" + index}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm last:pb-1"
            >
              <ApiKeyTimestamp value={changedAt} format={timeFormat} />
              <span className="flex gap-1.5 text-xs font-medium tabular-nums">
                <span className="rounded-nx-sm bg-nx-accent-wash px-2 py-0.5 text-nx-ink">
                  <span className="sr-only">{t("apikeys.scopesPanel.added")} </span>
                  <bdi dir="ltr">+{number.format(added)}</bdi>
                </span>
                <span className="rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 text-nx-ink-2">
                  <span className="sr-only">{t("apikeys.scopesPanel.removed")} </span>
                  <bdi dir="ltr">−{number.format(removed)}</bdi>
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
