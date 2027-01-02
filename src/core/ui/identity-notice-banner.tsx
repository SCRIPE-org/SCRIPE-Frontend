"use client";

import * as React from "react";
import { Check, Copy, Lock, type LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { EntityIconTile, type EntityIconTone } from "@core/ui/entity-icon-tile";

export interface IdentityNoticeBannerProps {
  readonly icon: LucideIcon;
  readonly iconTone?: EntityIconTone;
  readonly title: React.ReactNode;
  readonly subtitle?: React.ReactNode;
  /** Optional public non-secret identifier shown with `<bdi dir="ltr">` and copy control. */
  readonly publicId?: string;
  readonly publicIdLabel?: string;
  /** Controls whether the public ID copy button is shown (default `true`; pass `false` when FLS-restricted). */
  readonly canCopyPublicId?: boolean;
  readonly copyLabel?: string;
  readonly copiedLabel?: string;
  readonly badge?: React.ReactNode;
  /** Optional notice panel anchored at the inline end (e.g. "Secret not available here"). */
  readonly noticeIcon?: LucideIcon;
  readonly noticeTone?: "neutral" | "warning" | "info";
  readonly noticeTitle?: React.ReactNode;
  readonly noticeDescription?: React.ReactNode;
  readonly className?: string;
  readonly testId?: string;
}

/**
 * Split identity & security-notice banner used across credential Edit/Detail pages:
 * entity icon + title + copyable public ID on inline-start | locked/info notice on inline-end.
 * Never accepts or renders secrets — strictly public metadata only.
 */
export function IdentityNoticeBanner({
  icon,
  iconTone = "lime",
  title,
  subtitle,
  publicId,
  publicIdLabel,
  canCopyPublicId = true,
  copyLabel = "Copy ID",
  copiedLabel = "Copied",
  badge,
  noticeIcon: NoticeIcon = Lock,
  noticeTone = "neutral",
  noticeTitle,
  noticeDescription,
  className,
  testId,
}: IdentityNoticeBannerProps) {
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!publicId) return;
    try {
      await navigator.clipboard?.writeText(publicId);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      data-testid={testId}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-stretch lg:divide-x lg:divide-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] rtl:lg:divide-x-reverse",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
        <EntityIconTile icon={icon} tone={iconTone} size="lg" />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold leading-tight text-nx-ink">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="truncate text-xs text-nx-ink-2">{subtitle}</p>}
          {publicId && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-nx-ink-3">
              {publicIdLabel && <span>{publicIdLabel}:</span>}
              <code dir="ltr" className="font-mono text-xs font-medium text-nx-ink-2 tabular-nums">
                {publicId}
              </code>
              {canCopyPublicId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  aria-label={copied ? copiedLabel : copyLabel}
                  className="h-6 min-h-0 gap-1 rounded-md px-1.5 text-[11px] text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                >
                  {copied ? (
                    <Check
                      className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{copied ? copiedLabel : copyLabel}</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {(noticeTitle || noticeDescription) && (
        <div
          data-notice-tone={noticeTone}
          className={cn(
            "flex shrink-0 items-center gap-3 px-4 py-3 lg:max-w-sm",
            noticeTone === "warning"
              ? "bg-amber-50/60 dark:bg-amber-950/20"
              : noticeTone === "info"
                ? "bg-sky-50/60 dark:bg-sky-950/20"
                : "bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))]",
          )}
        >
          <EntityIconTile
            icon={NoticeIcon}
            tone={noticeTone === "warning" ? "amber" : noticeTone === "info" ? "sky" : "slate"}
            size="sm"
          />
          <div className="min-w-0 space-y-0.5 text-xs">
            {noticeTitle && <div className="font-semibold text-nx-ink">{noticeTitle}</div>}
            {noticeDescription && <p className="leading-snug text-nx-ink-2">{noticeDescription}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
