"use client";

import React, { useMemo, useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { QrPassCard } from "@core/ui/qr-pass-card";
import { isMinorAge } from "@core/utils/date";
import { preferredName } from "@modules/academy/shared";
import type {
  AcademyAthlete,
  AthleteCard as AthleteCardModel,
  AthleteQr,
} from "../../domain/entities/AcademyAthlete";

type StatusBadgeVariant = "success" | "destructive" | "warning";

export function resolveAthleteCardStatusVariant(status: string): StatusBadgeVariant {
  const normalized = status.toLowerCase();
  if (normalized === "active") return "success";
  if (normalized === "suspended" || normalized === "revoked") return "destructive";
  return "warning";
}

export function localizeAthleteCardStatus(status: string, t: (key: string) => string): string {
  switch (status.toLowerCase()) {
    case "active":
      return t("academyAthletes.statusActive");
    case "inactive":
      return t("academyAthletes.statusInactive");
    case "suspended":
      return t("academyAthletes.statusSuspended");
    case "revoked":
      return t("academyAthletes.statusRevoked");
    default:
      return status;
  }
}

export interface AthleteCardProps {
  athlete?: AcademyAthlete | null;
  cardData?: AthleteCardModel | null;
  qrData?: AthleteQr | null;
  onRotateQr?: (athleteId: string) => Promise<AthleteQr | null>;
  showActions?: boolean;
  className?: string;
}

export function AthleteCard({
  athlete,
  cardData,
  qrData,
  onRotateQr,
  showActions = true,
  className = "",
}: AthleteCardProps) {
  const { t, language } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyAthletes");
  const { toast } = useEnhancedToast();
  const rotateConfirm = useConfirmedAction();
  const [rotatedQr, setRotatedQr] = useState<AthleteQr | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const activeQr = rotatedQr ?? qrData ?? null;

  const membershipNumber =
    cardData?.membershipNumber || athlete?.membershipNumber || activeQr?.membershipNumber || "—";
  const firstNameEn = cardData?.firstNameEn || athlete?.firstNameEn || "";
  const lastNameEn = cardData?.lastNameEn || athlete?.lastNameEn || "";
  const firstNameAr = cardData?.firstNameAr || athlete?.firstNameAr || "";
  const lastNameAr = cardData?.lastNameAr || athlete?.lastNameAr || "";
  const fullNameEn = `${firstNameEn} ${lastNameEn}`.trim();
  const fullNameAr = `${firstNameAr} ${lastNameAr}`.trim();

  const holderPrimaryName = preferredName(fullNameEn, fullNameAr, language) || membershipNumber;
  const holderSecondaryRaw = language === "ar" ? fullNameEn : fullNameAr;
  const holderSecondaryName =
    holderSecondaryRaw && holderSecondaryRaw !== holderPrimaryName ? holderSecondaryRaw : null;

  const issuerName =
    preferredName(cardData?.academyNameEn, cardData?.academyNameAr, language) ||
    t("academyAthletes.academyFallback");
  const issuerSubtitle =
    preferredName(cardData?.primaryBranchNameEn, cardData?.primaryBranchNameAr, language) ||
    t("academyAthletes.branchFallback");

  const status = cardData?.status || athlete?.status || "Active";
  const statusLower = status.toLowerCase();
  const statusVariant = resolveAthleteCardStatusVariant(status);
  const localizedStatus = localizeAthleteCardStatus(status, t);

  const rawIssuedDate = cardData?.intakeDate || athlete?.intakeDate || null;
  const issuedYear = rawIssuedDate ? Number.parseInt(rawIssuedDate.slice(0, 4), 10) : Number.NaN;
  const issuedDate =
    !rawIssuedDate ||
    rawIssuedDate.startsWith("0001-") ||
    !Number.isFinite(issuedYear) ||
    issuedYear <= 1900
      ? null
      : rawIssuedDate;
  const cardToken = cardData?.cardToken || activeQr?.cardToken || "";
  const publicPath = cardToken ? `/academy/card/${encodeURIComponent(cardToken)}` : null;
  const shareUrl =
    activeQr?.cardUrl || (publicPath && origin ? `${origin}${publicPath}` : publicPath || "");

  const cardSports = cardData?.sports;
  const participations = athlete?.participations;

  const tags = useMemo(() => {
    const labels: string[] = [];
    if (cardSports?.length) {
      for (const sport of cardSports) {
        const sportName = preferredName(sport.sportNameEn, sport.sportNameAr, language);
        const disciplineName = preferredName(
          sport.disciplineNameEn,
          sport.disciplineNameAr,
          language,
        );
        const combined = disciplineName ? `${sportName} · ${disciplineName}` : sportName;
        if (combined) labels.push(combined);
      }
    } else if (participations?.length) {
      for (const part of participations) {
        if (!part.isActive) continue;
        const sportName = preferredName(part.sportNameEn, part.sportNameAr, language);
        const disciplineName = preferredName(
          part.disciplineNameEn,
          part.disciplineNameAr,
          language,
        );
        const combined = disciplineName ? `${sportName} · ${disciplineName}` : sportName;
        if (combined) labels.push(combined);
      }
    }
    return Array.from(new Set(labels));
  }, [cardSports, language, participations]);

  // Safeguarding law: for minor athletes (including missing/malformed DOB), only guardian phone may ever be targeted on WhatsApp.
  const isMinorAthlete = isMinorAge(athlete?.dateOfBirth) ?? athlete?.isMinor ?? true;
  const whatsappPhone = athlete
    ? isMinorAthlete
      ? (athlete.guardianPhone ?? null)
      : (athlete.phoneNumber ?? null)
    : null;

  const whatsappMessage = t("academyAthletes.whatsappShareMessage", {
    name: holderPrimaryName,
    membership: membershipNumber,
    url: shareUrl,
  });

  const handleRotateRequest = () => {
    if (!athlete?.id || !onRotateQr) return;
    const targetId = athlete.id;
    rotateConfirm.requestConfirmation(
      async () => {
        const nextQr = await onRotateQr(targetId);
        if (nextQr) {
          setRotatedQr(nextQr);
          toast.success(t("academyAthletes.rotateQrSuccess"));
        }
      },
      {
        title: t("academyAthletes.rotateQrConfirmTitle"),
        description: t("academyAthletes.rotateQrConfirmDesc"),
        variant: "warning",
        confirmButtonText: t("academyAthletes.confirm"),
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("academyAthletes.rotateQrError"));
        },
      },
    );
  };

  return (
    <>
      <QrPassCard
        badgeLabel={t("academyAthletes.digitalPassBadge")}
        verifiedLabel={statusLower === "active" ? t("academyAthletes.verifiedBadge") : false}
        issuerName={issuerName}
        issuerSubtitle={issuerSubtitle}
        holderPrimaryName={holderPrimaryName}
        holderSecondaryName={holderSecondaryName}
        holderSecondaryDir={language === "ar" ? "ltr" : "rtl"}
        credentialId={membershipNumber}
        credentialLabel={t("academyAthletes.membershipLabel")}
        statusLabel={localizedStatus}
        statusVariant={statusVariant}
        statusHeading={t("academyAthletes.colStatus")}
        issuedDate={issuedDate}
        issuedDateHeading={t("academyAthletes.intakeDateLabel")}
        tags={tags}
        tagsHeading={t("academyAthletes.sportsHeading")}
        emptyTagsLabel={t("academyAthletes.noActiveSports")}
        qrCodeDataUri={activeQr?.qrCodeDataUri ?? cardData?.qrCodeDataUri}
        qrAlt={holderPrimaryName}
        scanHint={t("academyAthletes.qrScanHint")}
        publicUrl={publicPath}
        footerTokenPreview={null}
        whatsappPhone={whatsappPhone}
        whatsappMessage={whatsappMessage}
        whatsappDisabledTooltip={t("academyAthletes.whatsappUnavailable")}
        showActions={showActions}
        className={className}
        extraActions={
          athlete?.id && onRotateQr ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRotateRequest}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("academyAthletes.rotateQr")}</span>
            </Button>
          ) : undefined
        }
      />

      <ConfirmationDialog
        open={rotateConfirm.isOpen}
        onOpenChange={(open) => {
          if (!open) rotateConfirm.cancel();
        }}
        title={rotateConfirm.options.title ?? t("academyAthletes.rotateQrConfirmTitle")}
        description={rotateConfirm.options.description ?? t("academyAthletes.rotateQrConfirmDesc")}
        confirmText={rotateConfirm.options.confirmButtonText ?? t("academyAthletes.confirm")}
        variant={rotateConfirm.options.variant ?? "warning"}
        isLoading={rotateConfirm.isPending}
        preventAutoClose
        onConfirm={rotateConfirm.execute}
        onCancel={rotateConfirm.cancel}
      />
    </>
  );
}
