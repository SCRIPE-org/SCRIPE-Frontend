"use client";

import React from "react";
import Link from "@core/routing/link";
import { ArrowLeft, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { PrintActionButton } from "@core/ui/print-action-button";
import { preferredName } from "@modules/academy/shared";
import {
  AthleteCard,
  localizeAthleteCardStatus,
  resolveAthleteCardStatusVariant,
} from "../components/AthleteCard";
import { usePublicAthleteCardViewModel } from "../viewmodels/usePublicAthleteCardViewModel";

export interface PublicAthleteCardViewProps {
  token: string;
}

/**
 * Presentation view rendering the public verified athlete safeguarding card.
 */
export function PublicAthleteCardView({ token }: PublicAthleteCardViewProps) {
  const { t, language } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyAthletes");

  const vm = usePublicAthleteCardViewModel(token);
  const cardData = vm.cardData;

  return (
    <div dir={vm.direction} className="min-h-screen bg-nx-ground text-nx-ink py-8 px-4">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-nx-accent-wash border border-nx-accent text-nx-accent text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyAthletes.cardAuthorityBadge")}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
            {t("academyAthletes.cardTitle")}
          </h1>
          <p className="text-sm text-nx-ink-2">{t("academyAthletes.cardSubtitle")}</p>
        </div>

        {vm.loading && (
          <Card className="border-nx-line bg-nx-raised">
            <CardContent className="p-6">
              <LoadingRegion loading={true} label={t("academyAthletes.cardVerifying")}>
                <div className="space-y-4">
                  <FormSkeleton fields={3} columns={1} showActions={false} />
                  <p className="text-center text-sm text-nx-ink-2">
                    {t("academyAthletes.cardVerifying")}
                  </p>
                </div>
              </LoadingRegion>
            </CardContent>
          </Card>
        )}

        {!vm.loading && vm.error && (
          <Card className="border-nx-line bg-nx-raised">
            <CardContent className="p-8 text-center space-y-4">
              <div className="h-14 w-14 rounded-full bg-nx-surface border border-nx-line text-nx-danger flex items-center justify-center mx-auto">
                <ShieldAlert className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-nx-ink">
                  {t("academyAthletes.cardVerificationFailed")}
                </h2>
                <p className="text-sm text-nx-danger">{vm.error}</p>
                <p className="text-xs text-nx-ink-2 pt-2">
                  {t("academyAthletes.cardInactiveHint")}
                </p>
              </div>
              <div className="pt-4 flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={vm.retry} className="gap-2">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>{t("academyAthletes.cardRetry")}</span>
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/" className="gap-2">
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{t("academyAthletes.cardHome")}</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!vm.loading && !vm.error && cardData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-nx-accent-wash border border-nx-accent text-nx-ink">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <ShieldCheck className="h-5 w-5 text-nx-accent" aria-hidden="true" />
                <span>
                  {t("academyAthletes.cardVerifiedBanner")}
                  {cardData.academyNameEn || cardData.academyNameAr
                    ? ` · ${preferredName(cardData.academyNameEn, cardData.academyNameAr, language)}`
                    : ""}
                </span>
              </div>
              <Badge variant={resolveAthleteCardStatusVariant(cardData.status)}>
                {localizeAthleteCardStatus(cardData.status, t)}
              </Badge>
            </div>

            <AthleteCard cardData={cardData} showActions={false} />

            <div className="flex justify-center print:hidden">
              <PrintActionButton />
            </div>

            <Alert>
              <AlertTitle className="text-xs font-semibold">
                {t("academyAthletes.cardSafeguardingTitle")}
              </AlertTitle>
              <AlertDescription className="text-xs text-nx-ink-2">
                {t("academyAthletes.cardSafeguardingBody")}
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
    </div>
  );
}
