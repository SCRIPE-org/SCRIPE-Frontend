import { useMemo } from "react";
import { CheckCircle2, Clock, CreditCard, PauseCircle, UserCheck, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  CellDate,
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  type CrudColumn,
  type CrudStatusTabItem,
  type StatGridItem,
} from "@core/crud";
import { Badge } from "@core/ui/badge";
import { preferredName } from "@modules/academy/shared";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";
import { resolveEnrollmentBillingDisplay } from "../components/academy-enrollment-settlement.utils";
import { enrollmentStatusTones, getStatusLabelKey } from "./enrollmentStatus";
import { summarizeEnrollments } from "./enrollmentSummary";
export const ALL_STATUS = "all";
export function useEnrollmentRoster(enrollments: AcademyEnrollment[], searchQuery: string) {
  const { t, language } = useI18n();
  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";

  const filteredEnrollments = useMemo(() => {
    if (!searchQuery.trim()) return enrollments;
    const q = searchQuery.toLowerCase();
    return enrollments.filter((item) => {
      const haystack = [
        item.athleteNameEn,
        item.athleteNameAr,
        item.offeringNameEn,
        item.offeringNameAr,
        item.financeInvoiceReference,
        item.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrollments, searchQuery]);

  const { kpiCards, statusTabs } = useMemo(() => {
    const {
      count,
      activeDistinct,
      distinctTotal,
      pendingReview,
      pendingPayment,
      pausedTransferred,
      withdrawnCompleted,
    } = summarizeEnrollments(enrollments);
    const kpiCards: StatGridItem[] = [
      {
        label: t("academyEnrollments.kpiActiveAthletes"),
        value: activeDistinct,
        icon: UserCheck,
        featured: true,
      },
      { label: t("academyEnrollments.kpiTotalDistinct"), value: distinctTotal, icon: Users },
      { label: t("academyEnrollments.kpiPendingReview"), value: pendingReview, icon: Clock },
      { label: t("academyEnrollments.kpiPendingPayment"), value: pendingPayment, icon: CreditCard },
      {
        label: t("academyEnrollments.kpiPausedTransferred"),
        value: pausedTransferred,
        icon: PauseCircle,
      },
      {
        label: t("academyEnrollments.kpiWithdrawnCompleted"),
        value: withdrawnCompleted,
        icon: CheckCircle2,
      },
    ];
    const statusTabs: CrudStatusTabItem[] = [
      { key: ALL_STATUS, label: t("academyEnrollments.allStatuses"), count: enrollments.length },
      {
        key: "Active",
        label: t("academyEnrollments.statusActive"),
        count: count("Active"),
        tone: "success",
      },
      {
        key: "PendingFinance",
        label: t("academyEnrollments.statusPendingFinance"),
        count: count("PendingFinance"),
        tone: "warning",
      },
      {
        key: "Review",
        label: t("academyEnrollments.statusReview"),
        count: count("Review"),
        tone: "info",
      },
      { key: "Paused", label: t("academyEnrollments.statusPaused"), count: count("Paused") },
      {
        key: "Withdrawn",
        label: t("academyEnrollments.statusWithdrawn"),
        count: count("Withdrawn"),
        tone: "danger",
      },
    ];
    return { kpiCards, statusTabs };
  }, [enrollments, t]);
  const columns: CrudColumn<AcademyEnrollment>[] = useMemo(
    () => [
      {
        key: "athleteNameEn",
        label: t("academyEnrollments.colAthlete"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => (
          <CellIdentity
            primary={
              <bdi>
                {preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
                  t("academyEnrollments.unnamedAthlete")}
              </bdi>
            }
            secondary={
              item.financeInvoiceReference ||
              item.externalSettlementReference ||
              t(resolveEnrollmentBillingDisplay(item).labelKey)
            }
            trailing={
              item.isAgeOverride ? (
                <Badge variant="warning">{t("academyEnrollments.ageOverrideBadge")}</Badge>
              ) : undefined
            }
          />
        ),
      },
      {
        key: "offeringNameEn",
        label: t("academyEnrollments.colOffering"),
        sortable: true,
        priority: "secondary",
        render: (_, item) => (
          <span className="text-xs font-medium text-nx-ink truncate block max-w-[200px]">
            <bdi>
              {preferredName(item.offeringNameEn, item.offeringNameAr, language) ||
                t("academyEnrollments.unnamedOffering")}
            </bdi>
          </span>
        ),
      },
      {
        key: "enrollmentDate",
        label: t("academyEnrollments.colDate"),
        sortable: true,
        priority: "detail",
        hideWhenSplit: true,
        hideOnMobile: true,
        render: (_, item) => (
          <CellDate value={item.enrollmentDate} format="medium" locale={locale} muted />
        ),
      },
      {
        key: "priceAmount",
        label: t("academyEnrollments.colAmount"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        hideWhenSplit: true,
        render: (_, item) => (
          <CellNumeric
            value={item.priceAmount}
            format="currency"
            currency={item.priceCurrency || undefined}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={locale}
          />
        ),
      },
      {
        key: "status",
        label: t("academyEnrollments.colStatus"),
        sortable: true,
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={t(getStatusLabelKey(item.status))}
            tone={enrollmentStatusTones[item.status] ?? "neutral"}
          />
        ),
      },
      {
        key: "billingStatus",
        label: t("academyEnrollments.colBilling"),
        sortable: true,
        priority: "core",
        render: (_, item) => {
          const display = resolveEnrollmentBillingDisplay(item);
          return <CellStatusDot label={t(display.labelKey)} tone={display.tone} />;
        },
      },
    ],
    [language, locale, t],
  );
  return { columns, kpiCards, statusTabs, filteredEnrollments };
}
