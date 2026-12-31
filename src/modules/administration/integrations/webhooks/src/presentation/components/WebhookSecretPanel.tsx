/**
 * WebhookSecretPanel
 *
 * Displays the non-exposed HMAC-SHA256 signing secret posture on GET detail reads.
 * Ordinary reads never reveal, slice, select, or copy secret material.
 * Full secrets are shown once via GeneratedWebhookSecretDialog (create) or
 * RotatedWebhookSecretDialog (rotate).
 */
"use client";

import { useState, type RefObject } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@core/ui/alert-dialog";
import { Clock, Info, Lock, RefreshCw, Shield } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

const MASKED_SENTINEL = "••••••••••••••••";

interface WebhookSecretPanelProps {
  hasPreviousSecret: boolean;
  previousSecretExpiresAt: string | null;
  onRotate: () => void;
  isRotating: boolean;
  /** Gates the Rotate Secret button — mirrors the backend's webhooks.update requirement. */
  canRotate: boolean;
  rotateButtonRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Presentation UI component rendering the hardened webhook secret posture panel.
 */
export function WebhookSecretPanel({
  hasPreviousSecret,
  previousSecretExpiresAt,
  onRotate,
  isRotating,
  canRotate,
  rotateButtonRef,
}: WebhookSecretPanelProps) {
  const { t, language } = useI18n();
  const [rotateDialogOpen, setRotateDialogOpen] = useState(false);

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
                <Shield className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <CardTitle className="text-base">{t("webhooks.secret")}</CardTitle>
                <CardDescription className="mt-0.5 text-xs">
                  {t("webhooks.secretDescription")}
                </CardDescription>
              </div>
            </div>
            {canRotate && (
              <Button
                ref={rotateButtonRef}
                variant="outline"
                size="sm"
                onClick={() => setRotateDialogOpen(true)}
                disabled={isRotating}
                loading={isRotating}
                className="gap-1.5"
              >
                {!isRotating && (
                  <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                )}
                {t("webhooks.rotateSecret")}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Static non-selectable sentinel — never slices, copies, or reveals GET data */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5">
            <span
              dir="ltr"
              aria-label={t("webhooks.secret")}
              className="select-none font-mono text-sm tracking-widest text-nx-ink-2"
            >
              {MASKED_SENTINEL}
            </span>
            <Badge variant="secondary" className="shrink-0 gap-1 py-0.5 leading-normal">
              <Lock className="size-3" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.secretNotExposed")}
            </Badge>
          </div>

          <div className="flex items-start gap-2 text-xs leading-relaxed text-nx-ink-3">
            <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <p>{t("webhooks.secretMaskedNote")}</p>
          </div>

          {/* HMAC-SHA256 verification contract */}
          <div className="space-y-1.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-nx-ink-2">
                {t("webhooks.signatureHeaderLabel")}
              </span>
              <bdi dir="ltr" className="font-mono text-xs font-semibold text-nx-ink">
                X-Webhook-Signature
              </bdi>
              <WebhookSetupGuideLink hash="payload" className="ms-auto h-7 gap-1 px-2 text-xs" />
            </div>
            <code
              dir="ltr"
              className="block font-mono text-xs leading-relaxed text-nx-ink-2 [overflow-wrap:anywhere]"
            >
              {t("webhooks.signatureFormula")}
            </code>
            <p className="text-xs leading-relaxed text-nx-ink-3">
              {t("webhooks.dualSignatureNote")}
            </p>
          </div>

          {/* Previous secret 24-hour grace period */}
          {hasPreviousSecret && previousSecretExpiresAt && (
            <div className="flex flex-wrap items-center gap-2 rounded-nx-md border border-info/30 bg-info/10 px-3.5 py-2.5">
              <Clock className="size-4 shrink-0 text-info" strokeWidth={1.75} aria-hidden="true" />
              <p className="flex-1 text-xs leading-relaxed text-nx-ink-2">
                {t("webhooks.previousSecretActive")}{" "}
                <strong className="font-mono text-nx-ink">
                  {new Intl.DateTimeFormat(
                    (language ?? "en").toLowerCase().startsWith("ar")
                      ? "ar-EG-u-nu-latn"
                      : resolveIntlLocale(language ?? "en"),
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "UTC",
                    },
                  ).format(new Date(previousSecretExpiresAt))}{" "}
                  UTC
                </strong>
              </p>
              <Badge variant="info" className="shrink-0 py-0.5 text-xs leading-normal">
                {t("webhooks.gracePeriod")}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rotate confirmation dialog */}
      <AlertDialog open={rotateDialogOpen} onOpenChange={setRotateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("webhooks.rotateSecretTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("webhooks.rotateSecretDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onRotate();
                setRotateDialogOpen(false);
              }}
            >
              {t("webhooks.rotateSecretConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
