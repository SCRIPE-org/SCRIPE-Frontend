"use client";

import { useState } from "react";
import {
  Braces,
  Check,
  ChevronDown,
  Copy,
  FileTerminal,
  Hexagon,
  LockKeyhole,
  SquareTerminal,
  Terminal,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@core/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { apiKeyExamples } from "./apiKeyExamples";

const clients = [
  ["powershell", Terminal],
  ["cmd", FileTerminal],
  ["dotnet", Braces],
  ["node", Hexagon],
] as const;

function Example({ client }: { client: keyof typeof apiKeyExamples }) {
  const { t } = useI18n();
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const code = apiKeyExamples[client];

  async function copyExample() {
    try {
      await navigator.clipboard.writeText(code);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <div className="overflow-hidden rounded-nx-md border border-nx-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line bg-nx-raised px-3 py-1.5">
        <span className="text-xs font-medium text-nx-ink-2" dir="ltr">
          {t(`apikeys.quickstart.${client}Runtime`)}
        </span>
        <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={copyExample}>
          {result === "copied" ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {t("apikeys.quickstart.copy")}
        </Button>
      </div>
      <output className="block text-xs text-nx-ink-2">
        {result && <span className="block px-3 pt-2">{t(`apikeys.quickstart.${result}`)}</span>}
      </output>
      {client === "cmd" && (
        <div className="grid gap-1 border-b border-nx-line p-3 text-sm">
          <span>{t("apikeys.quickstart.saveConfig")}</span>
          <code dir="ltr" className="break-all text-start">
            curl.exe -q --config scripe.curl
          </code>
        </div>
      )}
      <pre
        className="m-0 whitespace-pre-wrap p-3 text-start font-mono text-xs leading-5 text-nx-ink [overflow-wrap:anywhere]"
        dir="ltr"
      >
        <code dir="ltr">{code}</code>
      </pre>
    </div>
  );
}

/** This guide accepts no credential. Active keys can revisit it after the first request. */
export function ApiKeyQuickStart({ firstUse }: { firstUse: boolean }) {
  const { t } = useI18n();
  const [manualOpen, setManualOpen] = useState<boolean>();
  return (
    <Card className="min-w-0 overflow-hidden">
      <Collapsible open={manualOpen ?? firstUse} onOpenChange={setManualOpen}>
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="group h-auto w-full justify-start gap-3 whitespace-normal px-4 py-3 text-start"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-nx-md bg-nx-accent-wash text-nx-accent">
              <SquareTerminal className="size-5" aria-hidden />
            </span>
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-base font-semibold text-nx-ink">
                {t("apikeys.quickstart.guide")}
              </span>
              {firstUse && (
                <span className="text-xs font-normal text-nx-ink-2">
                  {t("apikeys.quickstart.title")}
                </span>
              )}
            </span>
            <code dir="ltr" className="hidden text-xs text-nx-ink-2 sm:inline">
              X-API-Key
            </code>
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 group-data-[state=open]:rotate-180"
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid min-w-0 gap-3 border-t border-nx-line px-4 py-3">
            <p className="flex items-start gap-2 text-sm text-nx-ink-2">
              <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0 text-nx-accent" />
              {t("apikeys.quickstart.server")}
            </p>
            <dl className="grid min-w-0 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              <dt>
                <code dir="ltr" className="text-xs font-semibold">
                  SCRIPE_API_URL
                </code>
              </dt>
              <dd className="text-nx-ink-2">{t("apikeys.quickstart.url")}</dd>
              <dt>
                <code dir="ltr" className="text-xs font-semibold">
                  SCRIPE_API_KEY
                </code>
              </dt>
              <dd className="text-nx-ink-2">{t("apikeys.quickstart.secret")}</dd>
            </dl>
            <Tabs defaultValue="powershell" className="min-w-0">
              <TabsList
                variant="pill"
                aria-label={t("apikeys.quickstart.language")}
                className="grid h-auto w-full grid-cols-2 sm:grid-cols-4"
              >
                {clients.map(([id, Icon]) => (
                  <TabsTrigger key={id} value={id} className="min-h-10 gap-1.5 px-1 text-xs">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    <bdi dir="ltr">{t(`apikeys.quickstart.${id}`)}</bdi>
                  </TabsTrigger>
                ))}
              </TabsList>
              {clients.map(([id]) => (
                <TabsContent key={id} value={id}>
                  <Example client={id} />
                </TabsContent>
              ))}
            </Tabs>
            <p className="text-xs leading-5 text-nx-ink-2">{t("apikeys.quickstart.result")}</p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
