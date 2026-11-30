"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Card } from "@core/ui/card";
import { Badge, type badgeVariants } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { WhatsAppShareButton } from "@core/ui/whatsapp-share-button";
import { PrintActionButton } from "@core/ui/print-action-button";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import type { VariantProps } from "class-variance-authority";

/** Strict allowlist for server-generated PNG QR data URIs (`RP-02`). */
export const VALID_QR_PNG_DATA_URI_REGEX = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

export function isValidQrPngDataUri(uri?: string | null): uri is string {
  if (!uri) return false;
  return VALID_QR_PNG_DATA_URI_REGEX.test(uri.trim());
}

function isSafeExternalOrRelativeUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface QrPassCardProps {
  /** Top badge label (e.g. "Digital Athlete Pass"). */
  badgeLabel?: string;
  /** Verified pill text (e.g. "Verified"). Set `false` to hide. */
  verifiedLabel?: string | false;
  /** Issuer / organization title (e.g. academy name). */
  issuerName: string;
  /** Secondary issuer location / branch line. */
  issuerSubtitle?: string | null;
  /** Primary holder display name. */
  holderPrimaryName: string;
  /** Optional secondary-script holder name (e.g. Arabic/English counterpart). */
  holderSecondaryName?: string | null;
  /** Explicit text direction for secondary name (`"ltr" | "rtl"`). */
  holderSecondaryDir?: "ltr" | "rtl";
  /** Credential / membership identifier shown in monospace LTR isolation. */
  credentialId: string;
  /** Label above the credential ID. */
  credentialLabel?: string;
  /** Status text (e.g. "Active"). */
  statusLabel?: string;
  statusVariant?: VariantProps<typeof badgeVariants>["variant"];
  statusHeading?: string;
  /** Issued / intake date string. */
  issuedDate?: string | null;
  issuedDateHeading?: string;
  /** Deduplicated tags / disciplines / entitlements to render as pills. */
  tags?: string[];
  tagsHeading?: string;
  emptyTagsLabel?: string;
  /** Server-generated PNG data URI (`data:image/png;base64,...`). */
  qrCodeDataUri?: string | null;
  qrAlt?: string;
  scanHint?: string;
  /** Optional public verification URL (relative or https). */
  publicUrl?: string | null;
  /** Optional token snippet or credential footer caption. */
  footerTokenPreview?: string | null;
  footerNote?: string;
  /** WhatsApp click-to-chat recipient phone (optional). */
  whatsappPhone?: string | null;
  whatsappMessage?: string;
  whatsappLabel?: string;
  whatsappDisabledTooltip?: string;
  /** Optional domain actions (e.g. Rotate Pass confirmed button) rendered in the action bar. */
  extraActions?: React.ReactNode;
  showActions?: boolean;
  printableId?: string;
  className?: string;
}

/**
 * Domain-agnostic, flat-matte QR credential card with strict PNG data-URI validation,
 * permanent white scanner quiet zone, print support, and safe external sharing.
 */
export function QrPassCard({
  badgeLabel,
  verifiedLabel,
  issuerName,
  issuerSubtitle,
  holderPrimaryName,
  holderSecondaryName,
  holderSecondaryDir,
  credentialId,
  credentialLabel,
  statusLabel,
  statusVariant = "success",
  statusHeading,
  issuedDate,
  issuedDateHeading,
  tags = [],
  tagsHeading,
  emptyTagsLabel,
  qrCodeDataUri,
  qrAlt,
  scanHint,
  publicUrl,
  footerTokenPreview,
  footerNote,
  whatsappPhone,
  whatsappMessage,
  whatsappLabel,
  whatsappDisabledTooltip,
  extraActions,
  showActions = true,
  printableId = "scripe-qr-pass-print",
  className,
}: QrPassCardProps) {
  const { t, direction } = useI18n();
  const [copied, setCopied] = React.useState(false);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const hasRawQr = Boolean(qrCodeDataUri && qrCodeDataUri.trim().length > 0);
  const hasValidQr = isValidQrPngDataUri(qrCodeDataUri);
  const safePublicUrl = isSafeExternalOrRelativeUrl(publicUrl) ? publicUrl.trim() : "";

  const resolvedBadgeLabel =
    badgeLabel ?? t("components.qrPass.digitalPass", { defaultValue: "Digital Pass" });
  const resolvedVerifiedLabel =
    verifiedLabel === false
      ? null
      : (verifiedLabel ?? t("components.qrPass.verified", { defaultValue: "Verified" }));
  const resolvedCredentialLabel =
    credentialLabel ?? t("components.qrPass.membershipId", { defaultValue: "ID" });
  const resolvedStatusHeading =
    statusHeading ?? t("components.qrPass.status", { defaultValue: "Status" });
  const resolvedIssuedHeading =
    issuedDateHeading ?? t("components.qrPass.issuedDate", { defaultValue: "Issued" });
  const resolvedScanHint =
    scanHint ?? t("components.qrPass.scanToVerify", { defaultValue: "Scan to verify" });

  const handleCopyLink = async () => {
    if (!safePublicUrl || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(safePublicUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Clipboard write unavailable in restricted browser contexts
    }
  };

  const handleOpenPublicView = () => {
    if (!safePublicUrl || typeof window === "undefined") return;
    window.open(safePublicUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div dir={direction} className={cn("space-y-4", className)}>
      <Card
        id={printableId}
        className="border-nx-line bg-nx-surface p-5 text-nx-ink print:m-0 print:border-black print:p-4 sm:p-6"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-nx-line pb-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="rounded-full">
                {resolvedBadgeLabel}
              </Badge>
              {resolvedVerifiedLabel && (
                <Badge variant="success" className="rounded-full">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {resolvedVerifiedLabel}
                </Badge>
              )}
            </div>
            <h3 className="truncate pt-1 text-lg font-bold tracking-tight text-nx-ink">
              {issuerName}
            </h3>
            {issuerSubtitle && (
              <p className="flex items-center gap-1.5 text-xs text-nx-ink-2">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                <span className="truncate">{issuerSubtitle}</span>
              </p>
            )}
          </div>

          <div className="text-end">
            <span className="block text-[11px] font-medium text-nx-ink-3">
              {resolvedCredentialLabel}
            </span>
            <span
              dir="ltr"
              className="mt-0.5 inline-block font-mono text-base font-bold tracking-wide text-nx-accent tabular-nums"
            >
              {credentialId}
            </span>
          </div>
        </div>

        {/* Body Grid: Holder Info & Scanner Quiet-Zone QR */}
        <div className="grid grid-cols-1 items-center gap-6 pt-4 md:grid-cols-3">
          <div className="space-y-3 md:col-span-2">
            <div>
              <div className="text-base font-bold text-nx-ink">{holderPrimaryName || "—"}</div>
              {holderSecondaryName && (
                <div
                  dir={holderSecondaryDir}
                  className="text-sm font-medium text-nx-ink-2"
                >
                  {holderSecondaryName}
                </div>
              )}
            </div>

            {(statusLabel || issuedDate) && (
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                {statusLabel && (
                  <div className="space-y-1">
                    <span className="flex items-center gap-1 text-[11px] text-nx-ink-3">
                      <UserCheck className="h-3 w-3 text-nx-ink-3" aria-hidden="true" />
                      {resolvedStatusHeading}
                    </span>
                    <Badge variant={statusVariant} className="rounded-full">
                      {statusLabel}
                    </Badge>
                  </div>
                )}
                {issuedDate && (
                  <div className="space-y-1">
                    <span className="flex items-center gap-1 text-[11px] text-nx-ink-3">
                      <Calendar className="h-3 w-3 text-nx-ink-3" aria-hidden="true" />
                      {resolvedIssuedHeading}
                    </span>
                    <span dir="ltr" className="inline-block font-mono font-medium text-nx-ink tabular-nums">
                      {issuedDate}
                    </span>
                  </div>
                )}
              </div>
            )}

            {(tags.length > 0 || emptyTagsLabel) && (
              <div className="space-y-1.5">
                {tagsHeading && (
                  <span className="block text-[11px] font-medium text-nx-ink-3">
                    {tagsHeading}
                  </span>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {tags.length > 0 ? (
                    tags.map((tag, idx) => (
                      <Badge key={`${tag}-${idx}`} variant="outline" className="rounded-full">
                        {tag}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-nx-ink-3">{emptyTagsLabel}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* QR Container with permanent bg-white scanner quiet zone */}
          <div className="flex flex-col items-center justify-center rounded-nx-lg border border-nx-line bg-nx-raised p-3">
            {hasValidQr ? (
              <div className="rounded-lg border border-nx-line bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrCodeDataUri!.trim()}
                  alt={
                    qrAlt ??
                    t("components.qrPass.qrAlt", {
                      id: credentialId,
                      defaultValue: `QR pass for ${credentialId}`,
                    })
                  }
                  className="h-32 w-32 object-contain"
                />
              </div>
            ) : hasRawQr ? (
              <div
                role="alert"
                className="flex h-36 w-36 flex-col items-center justify-center gap-1.5 rounded-nx-md border border-destructive/30 bg-destructive/10 p-3 text-center text-destructive"
              >
                <AlertCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-medium">
                  {t("components.qrPass.qrInvalid", { defaultValue: "Invalid QR code format" })}
                </span>
              </div>
            ) : (
              <div className="flex h-36 w-36 flex-col items-center justify-center gap-1.5 rounded-nx-md border border-dashed border-nx-line bg-nx-surface p-3 text-center text-nx-ink-3">
                <QrCode className="h-8 w-8 shrink-0" aria-hidden="true" />
                <span className="text-[11px]">
                  {t("components.qrPass.qrUnavailable", { defaultValue: "QR code unavailable" })}
                </span>
              </div>
            )}
            <span className="mt-2 text-center font-mono text-[11px] font-medium text-nx-ink-3">
              {resolvedScanHint}
            </span>
          </div>
        </div>

        {(footerNote || footerTokenPreview) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-nx-line pt-3 text-[11px] text-nx-ink-3">
            <span>{footerNote}</span>
            {footerTokenPreview && (
              <span dir="ltr" className="font-mono tabular-nums">
                {footerTokenPreview}
              </span>
            )}
          </div>
        )}
      </Card>

      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            {whatsappMessage !== undefined && (
              <WhatsAppShareButton
                phone={whatsappPhone}
                message={whatsappMessage}
                label={whatsappLabel}
                disabledTooltip={whatsappDisabledTooltip}
              />
            )}
            <PrintActionButton />
            {extraActions}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {safePublicUrl && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyLink}
                  className="gap-1.5 text-xs"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? t("components.qrPass.copied", { defaultValue: "Link copied" })
                      : t("components.qrPass.copyUrl", { defaultValue: "Copy link" })}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleOpenPublicView}
                  className="gap-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t("components.qrPass.openPublicView", { defaultValue: "Open view" })}
                  </span>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
