import { useMemo } from "react";
import { Activity, AlertTriangle, CheckCircle2, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  CellIdentity,
  CellStatusDot,
  type CrudColumn,
  type CrudStatusTabItem,
  type StatGridItem,
} from "@core/crud";
import { Badge } from "@core/ui/badge";
import { preferredName } from "@modules/academy/shared";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";

import { countAthletes, uniqueParticipations } from "./athleteRosterData";

export function useAthleteColumns() {
  const { t, language } = useI18n();
  const columns: CrudColumn<AcademyAthlete>[] = useMemo(
    () => [
      {
        key: "firstNameEn",
        label: t("academyAthletes.colAthlete"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => {
          const nameEn = `${item.firstNameEn} ${item.lastNameEn}`.trim();
          const nameAr = `${item.firstNameAr} ${item.lastNameAr}`.trim();
          return (
            <CellIdentity
              primary={<bdi>{preferredName(nameEn, nameAr, language)}</bdi>}
              secondary={<span className="font-mono">{item.membershipNumber}</span>}
            />
          );
        },
      },
      {
        key: "isMinor",
        label: t("academyAthletes.colAgeGroup"),
        sortable: true,
        priority: "secondary",
        render: (_, item) => (
          <CellStatusDot
            label={item.isMinor ? t("academyAthletes.minorBadge") : t("academyAthletes.adultBadge")}
            tone={item.isMinor ? "info" : "neutral"}
          />
        ),
      },
      {
        key: "participations",
        label: t("academyAthletes.colSports"),
        priority: "secondary",
        render: (_, item) => {
          const unique = uniqueParticipations(item);
          return unique.length ? (
            <div className="flex flex-wrap gap-1">
              {unique.map((p) => (
                <Badge key={p.id} variant="outline">
                  {preferredName(p.sportNameEn, p.sportNameAr, language)}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-xs text-nx-ink-3">{t("academyAthletes.noActiveSports")}</span>
          );
        },
      },
      {
        key: "guardianConsentSigned",
        label: t("academyAthletes.colConsent"),
        sortable: true,
        priority: "detail",
        hideOnMobile: true,
        render: (_, item) => (
          <CellStatusDot
            label={
              item.medicalClearanceSigned
                ? t("academyAthletes.statusCleared")
                : t("academyAthletes.tabPending")
            }
            tone={item.medicalClearanceSigned ? "success" : "warning"}
          />
        ),
      },
      {
        key: "status",
        label: t("academyAthletes.colStatus"),
        sortable: true,
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={item.status}
            tone={item.status === "Active" ? "success" : "neutral"}
          />
        ),
      },
    ],
    [language, t],
  );
  return columns;
}

export function useAthleteSummary(athletesList: AcademyAthlete[]) {
  const { t } = useI18n();
  return useMemo(() => {
    const { total, cleared, alerts, pending } = countAthletes(athletesList);
    const kpiCards: StatGridItem[] = [
      { label: t("academyAthletes.kpiTotal"), value: total, icon: Users, featured: true },
      { label: t("academyAthletes.kpiCleared"), value: cleared, icon: CheckCircle2 },
      { label: t("academyAthletes.kpiAlert"), value: alerts, icon: AlertTriangle },
      { label: t("academyAthletes.kpiPending"), value: pending, icon: Activity },
    ];
    const statusTabs: CrudStatusTabItem[] = [
      { key: "all", label: t("academyAthletes.tabAll"), count: athletesList.length },
      {
        key: "cleared",
        label: t("academyAthletes.tabCleared"),
        count: cleared,
        tone: "success",
      },
      {
        key: "alert",
        label: t("academyAthletes.tabAlert"),
        count: alerts,
        tone: "danger",
      },
      {
        key: "pending",
        label: t("academyAthletes.tabPending"),
        count: pending,
        tone: "warning",
      },
    ];
    return { kpiCards, statusTabs };
  }, [athletesList, t]);
}
