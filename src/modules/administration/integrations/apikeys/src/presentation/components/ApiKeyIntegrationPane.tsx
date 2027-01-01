"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareCode } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import type { ApiKeyIntegrationTab } from "./apiKeyIntegrationPrompts";

type CopyNotice = "copiedSnippet" | "copiedAiPrompt" | "failed" | null;

export interface ApiKeyIntegrationPaneProps {
  readonly tab: ApiKeyIntegrationTab;
  readonly snippet: string | null;
  readonly prompt: string;
}

/** Dual Copy snippet / Copy AI prompt panel with LTR code block and polite live status. */
export function ApiKeyIntegrationPane({ tab, snippet, prompt }: ApiKeyIntegrationPaneProps) {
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
              <MessageSquareCode aria-hidden="true" className="size-3.5" />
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
        className="nexus-custom-scrollbar overscroll-contain m-0 max-h-80 overflow-auto whitespace-pre-wrap bg-[#0f1419] p-3.5 text-start font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
      >
        <code dir="ltr">{snippet ?? prompt}</code>
      </pre>
    </div>
  );
}
