"use client";

import React from "react";
import { useRouter } from "@core/routing/navigation";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { CellAvatar, CellDate } from "@core/crud/cells";
import { Building2, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { useCrmCurrency } from "@modules/crm/shared";
import { useCrmWorkflowsStore } from "@modules/crm/types";
import type { CrmOpportunity } from "../../../domain/entities/OpportunityEntity";

/** Props for `KanbanCard`. */
export interface KanbanCardProps {
  opportunity: CrmOpportunity;
  currentStageIndex: number;
  totalStages: number;
  slaTargetDays?: number;
  cardDensity?: "Compact" | "Standard" | "Executive";
  onMoveForward?: (opp: CrmOpportunity) => void;
  onMoveBackward?: (opp: CrmOpportunity) => void;
  isDragging?: boolean;
  onDragStart?: (opp: CrmOpportunity) => void;
  onDragEnd?: () => void;
}

/** Compact matte Kanban deal card aligned with Nexus showcase density, SLA badges, and keyboard navigation. */
export function KanbanCard({
  opportunity,
  currentStageIndex,
  totalStages,
  slaTargetDays,
  cardDensity = "Standard",
  onMoveForward,
  onMoveBackward,
  isDragging = false,
  onDragStart,
  onDragEnd,
}: KanbanCardProps) {
  const router = useRouter();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const intlLocale = resolveIntlLocale(language);
  const { baseCurrency, autoConvertToBase, convertAmount } = useCrmCurrency();
  const activeDealWorkflow = useCrmWorkflowsStore((s) => s.getActiveWorkflow("deal"));

  const matchedStage = activeDealWorkflow?.stages.find(
    (st) => st.stageKey === opportunity.stageKey,
  );
  const effectiveSlaDays = slaTargetDays ?? matchedStage?.slaDays ?? 0;
  const stageTimestamp = opportunity.enteredStageAtUtc || opportunity.createdAt;
  const createdMs = stageTimestamp ? new Date(stageTimestamp).getTime() : NaN;
  const ageDays = !isNaN(createdMs)
    ? Math.max(0, Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24)))
    : 0;
  const isRotting =
    opportunity.status === "Open" && effectiveSlaDays > 0 && ageDays > effectiveSlaDays;

  const isMasked = opportunity.maskedFieldKeys?.includes("estimatedAmount");
  const currencyCode = opportunity.currencyCode || "SAR";
  const formattedAmount = isMasked
    ? "••••••"
    : opportunity.estimatedAmount != null
      ? `${currencyCode} ${Number(opportunity.estimatedAmount).toLocaleString(intlLocale)}`
      : "—";

  const showConvertedBadge =
    !isMasked &&
    autoConvertToBase &&
    opportunity.estimatedAmount != null &&
    currencyCode.toUpperCase() !== baseCurrency.toUpperCase();
  const convertedInBase = showConvertedBadge
    ? Math.round(convertAmount(Number(opportunity.estimatedAmount), currencyCode, baseCurrency))
    : null;

  const closeDateObj = opportunity.targetCloseDate ? new Date(opportunity.targetCloseDate) : null;
  const validCloseDate =
    closeDateObj && !isNaN(closeDateObj.getTime()) && closeDateObj.getFullYear() > 1900
      ? opportunity.targetCloseDate
      : null;

  const accountLabel =
    opportunity.accountDisplayName ||
    opportunity.canonicalContactDisplayName ||
    opportunity.primaryContactName;
  const winPct = matchedStage?.winProbabilityPercent;
  const canMoveBackward = currentStageIndex > 0;
  const canMoveForward = currentStageIndex < totalStages - 1;

  const handleCardClick = () => router.push(`/crm/opportunities/${opportunity.id}`);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCardClick();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (isRtl) {
        if (canMoveBackward) onMoveBackward?.(opportunity);
      } else {
        if (canMoveForward) onMoveForward?.(opportunity);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (isRtl) {
        if (canMoveForward) onMoveForward?.(opportunity);
      } else {
        if (canMoveBackward) onMoveBackward?.(opportunity);
      }
    }
  };

  return (
    <Card
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      onDragStart={() => onDragStart?.(opportunity)}
      onDragEnd={() => onDragEnd?.()}
      tabIndex={0}
      role="article"
      data-testid="kanban-card"
      data-opportunity-id={opportunity.id}
      data-card-density={cardDensity}
      aria-label={`${opportunity.title}, ${formattedAmount}`}
      className={cn(
        "group relative cursor-grab active:cursor-grabbing select-none",
        cardDensity === "Compact"
          ? "p-2.5 space-y-1.5"
          : cardDensity === "Executive"
            ? "p-3.5 space-y-2.5"
            : "p-3 space-y-2",
        "bg-nx-surface border border-nx-line hover:border-nx-line-hi transition-colors",
        "rounded-nx-lg focus:outline-none focus:ring-1 focus:ring-nx-accent shadow-none",
        isDragging && "opacity-40 scale-[0.98]",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h4
          className="text-[13px] font-semibold text-nx-ink group-hover:text-nx-accent transition-colors line-clamp-2 text-start leading-snug"
          title={opportunity.title}
        >
          {opportunity.title}
        </h4>
        {isRotting ? (
          <Badge
            variant="outline"
            data-testid="kanban-card-rotting-badge"
            title={t("crmOpportunities.kanban.rottingTooltip", {
              ageDays,
              slaDays: effectiveSlaDays,
            })}
            className="shrink-0 text-[11px] px-1.5 py-0 font-semibold border-destructive/40 text-destructive bg-destructive/10 inline-flex items-center gap-0.5"
          >
            <Flame className="size-3" />
            <span>{ageDays}d</span>
          </Badge>
        ) : null}
      </div>

      {accountLabel && (
        <div className="flex items-center gap-1.5 text-xs text-nx-ink-2 min-w-0">
          <Building2 className="size-3.5 text-nx-ink-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{accountLabel}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          <span dir="ltr" className="text-sm font-bold text-nx-ink tabular-nums truncate block">
            {formattedAmount}
          </span>
          {convertedInBase !== null && (
            <span
              data-testid="kanban-card-converted-amount"
              dir="ltr"
              className="text-[11px] font-medium text-nx-ink-3 tabular-nums block"
            >
              ≈ {baseCurrency} {convertedInBase.toLocaleString(intlLocale)}
            </span>
          )}
        </div>
        {opportunity.status === "Won" ? (
          <CheckCircle2 className="size-4 text-success shrink-0" aria-hidden="true" />
        ) : winPct !== undefined ? (
          <span className="shrink-0 rounded-full border border-nx-line bg-nx-raised px-2 py-0.5 text-[11px] font-medium text-nx-ink-2 tabular-nums">
            {winPct}%
          </span>
        ) : null}
      </div>

      {cardDensity === "Executive" && (
        <div
          data-testid="kanban-card-executive-strip"
          className="flex items-center justify-between gap-1 text-[11px] text-nx-ink-3 tabular-nums"
        >
          <span>
            {t("crmOpportunities.kanban.slaPrefix", { defaultValue: "SLA" })}: {ageDays}d
            {effectiveSlaDays > 0 ? ` / ${effectiveSlaDays}d` : ""}
          </span>
          <span>
            {t(`crmOpportunities.dealKind.${opportunity.dealKind}`, {
              defaultValue:
                opportunity.dealKind === "NewBusiness" ? "New Business" : opportunity.dealKind,
            })}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-nx-line text-xs text-nx-ink-3">
        <div className="min-w-0 flex-1">
          <CellAvatar
            name={opportunity.ownerDisplayName || t("crmOpportunities.kanban.swimlaneUnassigned")}
            size="xs"
          />
        </div>
        {validCloseDate && (
          <CellDate
            value={validCloseDate}
            format="short"
            muted
            leadingIcon={<Calendar className="size-3" />}
            className="text-[11px] shrink-0"
          />
        )}
        <div
          className="flex items-center gap-0.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={!canMoveBackward}
            onClick={() => onMoveBackward?.(opportunity)}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={t("crmOpportunities.kanban.moveBackward", {
              defaultValue: "Move backward",
            })}
            className="size-6 p-0 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised rounded disabled:opacity-30"
          >
            {isRtl ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={!canMoveForward}
            onClick={() => onMoveForward?.(opportunity)}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={t("crmOpportunities.kanban.moveForward", { defaultValue: "Move forward" })}
            className="size-6 p-0 text-nx-ink-3 hover:text-nx-ink hover:bg-nx-raised rounded disabled:opacity-30"
          >
            {isRtl ? <ChevronLeft className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </Button>
        </div>
      </div>
    </Card>
  );
}
