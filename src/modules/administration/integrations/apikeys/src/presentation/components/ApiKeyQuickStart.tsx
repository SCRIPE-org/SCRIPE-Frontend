"use client";

import { useState } from "react";
import { resolveIntlLocale } from "@core/common/utils";
import {
  Braces,
  Check,
  ChevronDown,
  Copy,
  FileCode2,
  Hexagon,
  LockKeyhole,
  Sparkles,
  SquareTerminal,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@core/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import type { ApiKeyEnvironment } from "../../domain/entities/ApiKeyMetadata";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import {
  API_KEY_INTEGRATION_TABS,
  buildApiKeyAiPrompt,
  buildApiKeySnippet,
  resolveSafeApiBaseUrl,
  resolveSafeApiKeyEnvironment,
  type ApiKeyIntegrationTab,
} from "./apiKeyIntegrationPrompts";
import { ApiKeySetupGuideLink } from "./ApiKeySetupGuideLink";

const INTEGRATION_TABS: readonly {
  readonly id: ApiKeyIntegrationTab;
  readonly icon: LucideIcon;
}[] = [
  { id: "curl", icon: Terminal },
  { id: "node", icon: Hexagon },
  { id: "python", icon: FileCode2 },
  { id: "dotnet", icon: Braces },
  { id: "powershell", icon: SquareTerminal },
  { id: "other", icon: Sparkles },
];

export interface ApiKeyQuickStartProps {
  readonly firstUse: boolean;
  readonly environment?: ApiKeyEnvironment;
  readonly scopes?: readonly string[];
}

type CopyNotice = "copiedSnippet" | "copiedAiPrompt" | "failed" | null;

function IntegrationPane({
  tab,
  snippet,
  prompt,
}: {
  readonly tab: ApiKeyIntegrationTab;
  readonly snippet: string | null;
  readonly prompt: string;
}) {
  const { t } = useI18n();
  const [notice, setNotice] = useState<CopyNotice>(null);

  async function copyText(value: string, okKey: "copiedSnippet" | "copiedAiPrompt") {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(okKey);
    } catch {
      setNotice("failed");
    }
  }

  const displayed = snippet ?? prompt;

  return (
    <div className="overflow-hidden rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,var(--nx-surface))] px-3 py-2">
        <span className="min-w-0 truncate text-xs font-medium text-nx-ink-2">
          <bdi dir={tab === "other" ? undefined : "ltr"}>
            {t(`apikeys.quickstart.${tab}Runtime`)}
          </bdi>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {snippet !== null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 bg-nx-surface px-2.5 text-xs"
              onClick={() => void copyText(snippet, "copiedSnippet")}
            >
              {notice === "copiedSnippet" ? (
                <Check
                  aria-hidden="true"
                  className="size-3.5 text-emerald-600 dark:text-emerald-400"
                />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
              {t("apikeys.quickstart.copySnippet")}
            </Button>
          )}
          <Button
            type="button"
            variant={snippet === null ? "default" : "secondary"}
            size="sm"
            className="h-7 gap-1.5 px-2.5 text-xs font-medium"
            onClick={() => void copyText(prompt, "copiedAiPrompt")}
          >
            {notice === "copiedAiPrompt" ? (
              <Check aria-hidden="true" className="size-3.5" />
            ) : (
              <Sparkles aria-hidden="true" className="size-3.5" />
            )}
            {t("apikeys.quickstart.copyAiPrompt")}
          </Button>
        </div>
      </div>

      <output
        aria-live="polite"
        className={
          notice
            ? "block border-b border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] bg-nx-surface px-3 py-1.5 text-xs text-nx-ink-2"
            : "sr-only"
        }
      >
        {notice ? t(`apikeys.quickstart.${notice}`) : ""}
      </output>

      <pre
        dir="ltr"
        className="m-0 max-h-80 overflow-auto whitespace-pre-wrap bg-[#0f1419] p-3.5 text-start font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
      >
        <code dir="ltr">{displayed}</code>
      </pre>
    </div>
  );
}

/** Zero-secret 6-tab Integration Kit with dual Copy controls and FLS omission. */
export function ApiKeyQuickStart({ firstUse, environment, scopes }: ApiKeyQuickStartProps) {
  const { t, language = "en", direction } = useI18n();
  const restricted = useIsApiKeyFieldRestricted();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const [manualOpen, setManualOpen] = useState<boolean>();
  const [activeTab, setActiveTab] = useState<ApiKeyIntegrationTab>("curl");

  const isScopesRestricted = restricted("scopes");
  const isEnvironmentRestricted = restricted("environment");
  const safeEnv = resolveSafeApiKeyEnvironment(environment, isEnvironmentRestricted);
  const ctx = {
    baseUrl: resolveSafeApiBaseUrl(import.meta.env?.VITE_API_URL),
    environment: safeEnv ?? undefined,
    scopes: isScopesRestricted ? undefined : scopes,
    isScopesRestricted,
    isEnvironmentRestricted,
  };

  return (
    <Card className="min-w-0 gap-0 overflow-hidden rounded-2xl">
      <Collapsible open={manualOpen ?? firstUse} onOpenChange={setManualOpen}>
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="group h-auto w-full justify-start gap-2.5 whitespace-normal rounded-none px-4 py-3 text-start sm:px-5"
          >
            <SquareTerminal
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-sm font-semibold text-nx-ink">
                {t("apikeys.quickstart.guide")}
              </span>
              {firstUse && (
                <span className="text-xs font-normal text-nx-ink-2">
                  {t("apikeys.quickstart.title")}
                </span>
              )}
            </span>
            <code
              dir="ltr"
              className="hidden rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs text-nx-ink-2 sm:inline"
            >
              X-API-Key
            </code>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3 group-data-[state=open]:rotate-180"
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid min-w-0 gap-3.5 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-xs text-nx-ink-2 sm:text-sm">
                <LockKeyhole
                  aria-hidden="true"
                  className="size-4 shrink-0 text-nx-ink-3"
                  strokeWidth={1.75}
                />
                {t("apikeys.quickstart.server")}
              </p>
              <ApiKeySetupGuideLink />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {safeEnv && (
                <Badge variant="secondary" className="font-normal">
                  {t("apikeys.quickstart.contextEnv", {
                    env: t(`apikeys.flagship.environments.${safeEnv}`),
                  })}
                </Badge>
              )}
              <Badge variant="secondary" className="font-normal">
                {isScopesRestricted
                  ? t("apikeys.quickstart.contextScopesRedacted")
                  : t("apikeys.quickstart.contextScopes", {
                      count: numbers.format(scopes?.length ?? 0),
                    })}
              </Badge>
              <span className="text-[11px] text-nx-ink-3">
                {t("apikeys.quickstart.envPlaceholderNote")}
              </span>
            </div>

            <ol className="grid min-w-0 gap-2 text-xs sm:grid-cols-3">
              {(["url", "secret", "run"] as const).map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_35%,var(--nx-surface))] p-2.5"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-5 shrink-0 place-items-center rounded-full border border-nx-line bg-nx-surface text-[11px] font-semibold tabular-nums text-nx-ink"
                  >
                    {numbers.format(index + 1)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-nx-ink">
                      {t(`apikeys.quickstart.${step}Title`)}
                    </div>
                    <p className="leading-snug text-nx-ink-2">{t(`apikeys.quickstart.${step}`)}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Tabs
              dir={direction}
              value={activeTab}
              onValueChange={(next) => {
                if ((API_KEY_INTEGRATION_TABS as readonly string[]).includes(next))
                  setActiveTab(next as ApiKeyIntegrationTab);
              }}
              className="min-w-0 space-y-2.5"
            >
              <TabsList
                variant="pill"
                aria-label={t("apikeys.quickstart.language")}
                className="flex h-auto w-full flex-wrap justify-start gap-1"
              >
                {INTEGRATION_TABS.map(({ id, icon: Icon }) => (
                  <TabsTrigger key={id} value={id} className="min-h-8 gap-1.5 px-2.5 text-xs">
                    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                    <bdi dir={id === "other" ? undefined : "ltr"}>
                      {t(`apikeys.quickstart.${id}`)}
                    </bdi>
                  </TabsTrigger>
                ))}
              </TabsList>
              {INTEGRATION_TABS.map(({ id }) => (
                <TabsContent key={id} value={id} className="mt-0 min-w-0">
                  <IntegrationPane
                    tab={id}
                    snippet={id === "other" ? null : buildApiKeySnippet(id, ctx)}
                    prompt={buildApiKeyAiPrompt(id, ctx)}
                  />
                </TabsContent>
              ))}
            </Tabs>

            <p className="text-xs leading-relaxed text-nx-ink-3">
              {t("apikeys.quickstart.result")}
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
