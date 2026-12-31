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
        "flex flex-col gap-3 rounded-nx-lg border border-nx-line bg-nx-surface p-4 lg:flex-row lg:items-center lg:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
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
              <code
                dir="ltr"
                className="rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-[11px] font-medium text-nx-ink-2"
              >
                {publicId}
              </code>
              {canCopyPublicId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  aria-label={copied ? copiedLabel : copyLabel}
                  className="h-6 min-h-0 gap-1 px-1.5 text-[11px] text-nx-ink-2 hover:text-nx-ink"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-nx-success" aria-hidden="true" />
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
            "flex max-w-md shrink-0 items-start gap-2.5 rounded-nx-md border px-3 py-2.5",
            noticeTone === "warning"
              ? "border-warning-strong/30 bg-warning/10"
              : noticeTone === "info"
                ? "border-info/30 bg-info/10"
                : "border-nx-line bg-nx-raised",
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
