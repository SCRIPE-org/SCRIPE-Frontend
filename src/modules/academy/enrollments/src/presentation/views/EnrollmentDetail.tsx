import { CheckCircle2, ExternalLink, Receipt, Send, XCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { CellStatusDot } from "@core/crud";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { preferredName } from "@modules/academy/shared";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";
import {
  isEnrollmentSettledForActivation,
  resolveEnrollmentBillingDisplay,
  resolveEnrollmentSettlementLabelKey,
} from "../components/academy-enrollment-settlement.utils";
import { enrollmentStatusTones, getStatusLabelKey } from "./enrollmentStatus";
import type { EnrollmentActions } from "./useEnrollmentActions";
export function EnrollmentDetail({
  item,
  actions,
}: {
  item: AcademyEnrollment;
  actions: EnrollmentActions;
}) {
  const { language, t } = useI18n();
  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";
  const athleteName =
    preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
    t("academyEnrollments.unnamedAthlete");
  const offeringName =
    preferredName(item.offeringNameEn, item.offeringNameAr, language) ||
    t("academyEnrollments.unnamedOffering");
  const billingDisplay = resolveEnrollmentBillingDisplay(item);
  const isSettled = isEnrollmentSettledForActivation(item);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5 border-b border-nx-line pb-3">
        <h3 className="text-base font-bold text-nx-ink truncate">
          <bdi>{athleteName}</bdi>
        </h3>
        <p className="text-xs text-nx-ink-2 truncate">
          <bdi>{offeringName}</bdi>
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <CellStatusDot
            label={t(getStatusLabelKey(item.status))}
            tone={enrollmentStatusTones[item.status] ?? "neutral"}
          />
          <CellStatusDot label={t(billingDisplay.labelKey)} tone={billingDisplay.tone} />
          {item.isAgeOverride && (
            <Badge variant="warning">{t("academyEnrollments.ageOverrideBadge")}</Badge>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
          <dt className="text-nx-ink-3">{t("academyEnrollments.colDate")}</dt>
          <dd className="font-medium text-nx-ink mt-0.5">{item.enrollmentDate}</dd>
        </div>
        <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
          <dt className="text-nx-ink-3">{t("academyEnrollments.colAmount")}</dt>
          <dd className="font-mono font-semibold text-nx-ink mt-0.5">
            {item.priceAmount.toLocaleString(locale, { minimumFractionDigits: 2 })}{" "}
            {item.priceCurrency}
          </dd>
        </div>
        <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
          <dt className="text-nx-ink-3">{t("academyEnrollments.settlementModeLabel")}</dt>
          <dd className="font-medium text-nx-ink mt-0.5">
            {t(resolveEnrollmentSettlementLabelKey(item.settlementMode))}
          </dd>
        </div>
        <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
          <dt className="text-nx-ink-3">
            {item.settlementMode === "ExternalSettlement"
              ? t("academyEnrollments.externalRefLabel")
              : t("academyEnrollments.colInvoice")}
          </dt>
          <dd className="font-mono text-nx-ink mt-0.5">
            {item.financeInvoiceReference || item.externalSettlementReference || "—"}
          </dd>
        </div>
        {item.notes && (
          <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
            <dt className="text-nx-ink-3">{t("academyEnrollments.fieldNotes")}</dt>
            <dd className="text-nx-ink mt-0.5" dir="auto">
              {item.notes}
            </dd>
          </div>
        )}
      </dl>

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-nx-line">
        {actions.canHandoff(item) && (
          <Button type="button" size="sm" onClick={() => actions.handoff(item)} className="gap-1.5">
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyEnrollments.actionHandoff")}</span>
          </Button>
        )}

        {actions.canConfirm(item) && (
          <Button
            type="button"
            size="sm"
            onClick={() => actions.external(item)}
            className="gap-1.5"
          >
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyEnrollments.actionConfirmExternal")}</span>
          </Button>
        )}

        {actions.canActivate(item) && (
          <Button
            type="button"
            size="sm"
            onClick={() => actions.activate(item)}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t(
                isSettled
                  ? "academyEnrollments.actionActivate"
                  : "academyEnrollments.actionCommercialOverride",
              )}
            </span>
          </Button>
        )}

        {actions.canWithdraw(item) && (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => actions.withdraw(item)}
            className="gap-1.5"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyEnrollments.actionWithdraw")}</span>
          </Button>
        )}

        <Button asChild size="sm" variant="outline">
          <a
            href={`/academy/fees-receivables?selected=${encodeURIComponent(item.id)}`}
            className="gap-1.5"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyEnrollments.tabPayments")}</span>
          </a>
        </Button>
      </div>
    </div>
  );
}
