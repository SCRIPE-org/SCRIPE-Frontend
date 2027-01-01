"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";

const MASKED_SECRET = "••••••••••••••••••••••••••••••••";

export interface OneTimeSecretVaultFieldProps {
  readonly secret: string | null;
  readonly label: string;
  readonly helperText: string;
}

type CopyState = "idle" | "copied" | "failed";

/**
 * Quiet one-time secret reveal field for Create/Rotate dialogs only.
 * Mount with `key={secret ?? "empty"}` so reveal and copy state reset on close.
 * Never mount this component on persistent GET Detail or Edit views.
 */
export function OneTimeSecretVaultField({
  secret,
  label,
  helperText,
}: OneTimeSecretVaultFieldProps) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function handleCopy() {
    if (!secret) return;
    try {
      if (!navigator.clipboard?.writeText) {
        setCopyState("failed");
        return;
      }
      await navigator.clipboard.writeText(secret);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="min-w-0">
      <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] pb-2">
          <span className="text-xs font-medium text-nx-ink-2">{label}</span>
          <span className="font-mono text-[11px] text-nx-ink-3">
            {t("apikeys.vault.shownOnce")}
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <code
            dir="ltr"
            aria-label={label}
            data-revealed={revealed ? "true" : "false"}
            className={cn(
              "min-w-0 flex-1 break-all font-mono text-xs leading-relaxed text-start",
              revealed ? "select-text text-nx-ink" : "select-none tracking-[0.12em] text-nx-ink-2",
            )}
          >
            {revealed && secret ? secret : MASKED_SECRET}
          </code>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-nx-ink-2 hover:text-nx-ink"
            aria-pressed={revealed}
            aria-label={revealed ? t("apikeys.vault.hide") : t("apikeys.vault.show")}
            disabled={!secret}
            onClick={() => setRevealed((prev) => !prev)}
          >
            {revealed ? (
              <EyeOff className="size-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Eye className="size-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 bg-nx-surface px-2.5 text-xs font-medium"
            aria-label={
              copyState === "copied" ? t("apikeys.vault.copied") : t("apikeys.vault.copy")
            }
            disabled={!secret}
            onClick={() => void handleCopy()}
          >
            {copyState === "copied" ? (
              <Check
                className="size-3.5 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <Copy className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>
              {copyState === "copied" ? t("apikeys.vault.copied") : t("apikeys.vault.copy")}
            </span>
          </Button>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-nx-ink-3">{helperText}</p>

      <output
        aria-live="polite"
        className={
          copyState === "idle"
            ? "sr-only"
            : copyState === "failed"
              ? "mt-1.5 block text-xs text-nx-danger"
              : "sr-only"
        }
      >
        {copyState === "copied"
          ? t("apikeys.vault.copiedNotice")
          : copyState === "failed"
            ? t("apikeys.vault.failed")
            : ""}
      </output>
    </div>
  );
}
