"use client";

/**
 * WebhookVerificationKit
 *
 * Supabase / Stripe / OWASP-grade dual-action webhook signature verification kit
 * embedded inside `WebhookDetailView -> Security & payload` (zero clutter on Overview).
 * Never exposes or embeds real signing secrets; strictly uses env var placeholders and
 * real `X-Webhook-Signature` / `X-Webhook-Timestamp` headers.
 */
import { useEffect, useRef, useState } from "react";
import {
  Braces,
  Check,
  Code2,
  CodeXml,
  Coffee,
  Copy,
  Cpu,
  FileCode2,
  Gem,
  Hexagon,
  MessageSquareCode,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../../domain/entities/WebhookMetadata";
import {
  WEBHOOK_VERIFICATION_TABS,
  buildWebhookVerificationSnippet,
  type WebhookVerificationContext,
  type WebhookVerificationTab,
} from "../webhookVerificationSnippets";
import { buildWebhookVerificationAiPrompt } from "../webhookVerificationPrompts";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

interface WebhookVerificationKitProps {
  context?: WebhookVerificationContext;
  className?: string;
}

const TAB_LABEL_KEYS: Record<WebhookVerificationTab, string> = {
  node: "webhooks.flagship.verifyKit.tabs.node",
  csharp: "webhooks.flagship.verifyKit.tabs.csharp",
  python: "webhooks.flagship.verifyKit.tabs.python",
  go: "webhooks.flagship.verifyKit.tabs.go",
  rust: "webhooks.flagship.verifyKit.tabs.rust",
  java: "webhooks.flagship.verifyKit.tabs.java",
  php: "webhooks.flagship.verifyKit.tabs.php",
  ruby: "webhooks.flagship.verifyKit.tabs.ruby",
  curl: "webhooks.flagship.verifyKit.tabs.curl",
  prompt: "webhooks.flagship.verifyKit.tabs.prompt",
};

const TAB_ICONS: Record<WebhookVerificationTab, LucideIcon> = {
  node: Hexagon,
  csharp: Braces,
  python: FileCode2,
  go: Code2,
  rust: Cpu,
  java: Coffee,
  php: CodeXml,
  ruby: Gem,
  curl: Terminal,
  prompt: MessageSquareCode,
};

function isVerificationTab(value: string): value is WebhookVerificationTab {
  return (WEBHOOK_VERIFICATION_TABS as readonly string[]).includes(value);
}

/**
 * Renders the 10-tab webhook signature verification kit with Supabase-style
 * `Copy snippet` and `Copy AI prompt` dual actions.
 */
export function WebhookVerificationKit({ context, className }: WebhookVerificationKitProps) {
  const { t } = useI18n();
  const { error: toastError } = useEnhancedToast();
  const [activeTab, setActiveTab] = useState<WebhookVerificationTab>("node");
  const [copiedTarget, setCopiedTarget] = useState<"snippet" | "prompt" | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const copyText = (text: string, target: "snippet" | "prompt") => {
    if (!navigator.clipboard?.writeText) {
      toastError({
        title: t("common.error"),
        description: t("webhooks.flagship.verifyKit.copyFailed"),
      });
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedTarget(target);
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => setCopiedTarget(null), 2000);
      })
      .catch(() => {
        toastError({
          title: t("common.error"),
          description: t("webhooks.flagship.verifyKit.copyFailed"),
        });
      });
  };

  const activePrompt = buildWebhookVerificationAiPrompt(activeTab, context);
  const activeSnippet =
    activeTab === "prompt" ? activePrompt : buildWebhookVerificationSnippet(activeTab, context);

  return (
    <Card className={className ? `min-w-0 rounded-2xl ${className}` : "min-w-0 rounded-2xl"}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
              <Code2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-base">{t("webhooks.flagship.verifyKit.title")}</CardTitle>
              <CardDescription className="mt-0.5 text-xs">
                {t("webhooks.flagship.verifyKit.subtitle")}
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab !== "prompt" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => copyText(activeSnippet, "snippet")}
              >
                {copiedTarget === "snippet" ? (
                  <Check className="size-3.5 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {t(
                  copiedTarget === "snippet"
                    ? "webhooks.flagship.verifyKit.snippetCopied"
                    : "webhooks.flagship.verifyKit.copySnippet",
                )}
              </Button>
            )}
            <Button
              type="button"
              variant="default"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              onClick={() => copyText(activePrompt, "prompt")}
            >
              {copiedTarget === "prompt" ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <MessageSquareCode className="size-3.5" aria-hidden="true" />
              )}
              {t(
                copiedTarget === "prompt"
                  ? "webhooks.flagship.verifyKit.promptCopied"
                  : "webhooks.flagship.verifyKit.copyAiPrompt",
              )}
            </Button>
          </div>
        </div>

        {/* 5-point OWASP + Stripe contract summary strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
          </Badge>
          <Badge variant="outline" className="font-mono text-xs">
            <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
          </Badge>
          <Badge variant="secondary" className="text-xs">
            <bdi dir="ltr">HMAC-SHA256</bdi>
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {t("webhooks.flagship.verifyKit.contractReplay")}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {t("webhooks.flagship.verifyKit.contractDualSig")}
          </Badge>
          <WebhookSetupGuideLink hash="payload" className="ms-auto h-7 gap-1 px-2 text-xs" />
        </div>
      </CardHeader>

      <CardContent className="min-w-0 max-w-full space-y-3 overflow-hidden pt-0">
        <Tabs
          value={activeTab}
          onValueChange={(next) => {
            if (isVerificationTab(next)) {
              setActiveTab(next);
              setCopiedTarget(null);
            }
          }}
          className="min-w-0 max-w-full space-y-3"
        >
          <TabsList
            variant="pill"
            aria-label={t("webhooks.flagship.verifyKit.tabsLabel")}
            className="flex h-auto w-full max-w-full min-w-0 flex-wrap justify-start gap-1"
          >
            {WEBHOOK_VERIFICATION_TABS.map((tab) => {
              const TabIcon = TAB_ICONS[tab];
              return (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="shrink-0 gap-1.5 whitespace-nowrap text-xs"
                >
                  <TabIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <bdi dir={tab === "curl" || tab === "prompt" ? undefined : "ltr"}>
                    {t(TAB_LABEL_KEYS[tab])}
                  </bdi>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {WEBHOOK_VERIFICATION_TABS.map((tab) => {
            const content =
              tab === "prompt"
                ? buildWebhookVerificationAiPrompt(tab, context)
                : buildWebhookVerificationSnippet(tab, context);
            return (
              <TabsContent key={tab} value={tab} className="mt-0 min-w-0">
                <pre
                  dir="ltr"
                  className={
                    tab === "prompt"
                      ? "nexus-custom-scrollbar overscroll-contain max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-nx-line bg-[#0f1419] p-4 text-start font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
                      : "nexus-custom-scrollbar overscroll-contain max-h-96 overflow-auto rounded-xl border border-nx-line bg-[#0f1419] p-4 text-start font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
                  }
                >
                  <code>{content}</code>
                </pre>
              </TabsContent>
            );
          })}
        </Tabs>

        <div className="flex items-start gap-2 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_55%,var(--nx-surface))] px-3.5 py-2.5 text-xs leading-relaxed text-nx-ink-2">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p>{t("webhooks.flagship.verifyKit.securityNote")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
