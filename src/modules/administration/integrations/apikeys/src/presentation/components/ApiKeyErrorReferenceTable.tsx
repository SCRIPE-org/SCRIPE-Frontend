"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@core/ui/collapsible";
import type { ApiKeyErrorReferenceEntry } from "../../domain/entities/ApiKeyEndpoints";

/** Collapsible HTTP status & error reference table (`401`, `403`, `429`, `503`). */
export function ApiKeyErrorReferenceTable({
  rows,
}: {
  readonly rows: readonly ApiKeyErrorReferenceEntry[];
}) {
  const { t, language = "en" } = useI18n();
  const [open, setOpen] = useState(false);
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="group h-8 w-full justify-between px-2 text-xs font-medium text-nx-ink-2"
        >
          <span>{t("apikeys.endpoints.errorRef.title")}</span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-nx-ink-3 group-data-[state=open]:rotate-180"
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-2 overflow-x-auto rounded-xl border border-nx-line">
          <table className="w-full min-w-[30rem] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-nx-line bg-nx-raised text-nx-ink-2">
                <th className="px-3 py-2 text-start font-medium">
                  {t("apikeys.endpoints.errorRef.status")}
                </th>
                <th className="px-3 py-2 text-start font-medium">
                  {t("apikeys.endpoints.errorRef.code")}
                </th>
                <th className="px-3 py-2 text-start font-medium">
                  {t("apikeys.endpoints.errorRef.meaning")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.status}
                  className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] last:border-b-0"
                >
                  <td className="px-3 py-2 font-mono tabular-nums text-nx-ink">
                    {numbers.format(row.status)}
                  </td>
                  <td className="px-3 py-2 font-mono text-nx-ink-2">
                    <bdi dir="ltr">{row.code}</bdi>
                  </td>
                  <td className="px-3 py-2 text-nx-ink-2">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
