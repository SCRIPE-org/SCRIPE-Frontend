import { ArrowLeft, Award, Calendar, Pencil, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { evaluateGroupCapacity, preferredName } from "@modules/academy/shared";
import type { TrainingGroup } from "../../domain/entities/TrainingGroup";
export function TrainingGroupHeader({
  group,
  canManage,
  handleBack,
  onEdit,
}: {
  group: TrainingGroup;
  canManage: boolean;
  handleBack: () => void;
  onEdit: () => void;
}) {
  const { t, language } = useI18n();
  const capacity = evaluateGroupCapacity(group.activeMemberCount, group.maxCapacity);

  const capacityVariant = capacity.isFull
    ? "destructive"
    : capacity.isNearFull
      ? "warning"
      : "success";
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-nx-line pb-4">
      <div className="flex items-start gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleBack}
          aria-label={t("academyGroups.backToGroups")}
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
              <bdi>{preferredName(group.nameEn, group.nameAr, language)}</bdi>
            </h1>
            {group.code && (
              <Badge variant="outline" className="font-mono">
                {group.code}
              </Badge>
            )}
            <Badge variant={group.status === "Active" ? "success" : "secondary"}>
              {group.status}
            </Badge>
            {(capacity.isFull ||
              capacity.isNearFull ||
              capacity.badgeLabelEn.toLowerCase() !== group.status.toLowerCase()) && (
              <Badge variant={capacityVariant}>
                {preferredName(capacity.badgeLabelEn, capacity.badgeLabelAr, language)}
              </Badge>
            )}
          </div>
          <p className="text-xs text-nx-ink-2 mt-0.5">
            <bdi>{preferredName(group.offeringNameEn, group.offeringNameAr, language)}</bdi>
          </p>
          {(group.scheduleDescriptionEn || group.scheduleDescriptionAr) && (
            <div className="flex items-center gap-1.5 text-xs text-nx-ink-2 mt-1">
              <Calendar className="size-3.5 text-nx-accent" aria-hidden="true" />
              <span>
                {preferredName(group.scheduleDescriptionEn, group.scheduleDescriptionAr, language)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {canManage && group.status !== "Archived" && (
          <Button variant="outline" size="sm" onClick={onEdit} className="gap-1.5">
            <Pencil className="size-3.5" aria-hidden="true" />
            <span>{t("academyGroups.editGroup")}</span>
          </Button>
        )}
        {(group.minAge != null || group.maxAge != null) && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nx-line bg-nx-raised text-xs">
            <Award className="size-4 text-nx-accent" aria-hidden="true" />
            <span className="text-nx-ink-2">{t("academyGroups.ageBracket")}:</span>
            <span className="font-bold text-nx-ink">
              {group.minAge ?? 0}–{group.maxAge ?? "∞"} {t("academyGroups.yearsShort")}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nx-line bg-nx-raised text-xs">
          <Users className="size-4 text-nx-accent" aria-hidden="true" />
          <span className="text-nx-ink-2">{t("academyGroups.capacity")}:</span>
          <span className="font-bold text-nx-ink">
            {group.activeMemberCount} / {group.maxCapacity}
          </span>
        </div>
      </div>
    </div>
  );
}
