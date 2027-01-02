"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import type { PublicFeature } from "../../../domain/entities";
import type { PlanPickerEdition } from "../../viewmodels/usePlanPicker";
import { ctaKeyForCheckoutMode, formatCurrency } from "../../helpers/planPickerLogic";

const RECOMMENDED_BADGE = "recommended" as const;
const MOST_POPULAR_BADGE = "mostPopular" as const;
const BEST_VALUE_BADGE = "bestValue" as const;
type BadgeKind = typeof RECOMMENDED_BADGE | typeof MOST_POPULAR_BADGE | typeof BEST_VALUE_BADGE;

function classifyEditionBadge(badge: string | null): BadgeKind | null {
  if (!badge) return null;
  const b = badge.toLowerCase();
  if (b.includes("popular")) return MOST_POPULAR_BADGE;
  if (b.includes("value") || b.includes("best")) return BEST_VALUE_BADGE;
  return null;
}

interface PlanCardProps {
  edition: PlanPickerEdition;
  billingCycle: "monthly" | "annual";
  currency: string;
  locale: string;
  isFxConverted: boolean;
  reasons: string[];
  isSelected?: boolean;
  index: number;
  onSelect: (edition: PlanPickerEdition, billingCycle: "monthly" | "annual") => void;
}

/**
 * Auth Campus frosted glass plan card (`.pcard`) rendering live backend pricing,
 * currency formatting (`tabular-nums`), and single precedence badge slot.
 */
export function PlanCard({
  edition,
  billingCycle,
  currency,
  locale,
  isFxConverted,
  reasons,
  isSelected = false,
  index,
  onSelect,
}: PlanCardProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();

  const badge: BadgeKind | null = edition.isRecommended
    ? RECOMMENDED_BADGE
    : classifyEditionBadge(edition.badge);

  const isFree = edition.priceDisplay === "free";
  const isCustom = edition.priceDisplay === "custom" || edition.checkoutMode === "contact-sales";

  const priceText = useMemo(() => {
    if (isFree || isCustom) return null;
    const amount = billingCycle === "monthly" ? edition.monthlyPrice : edition.annualPrice;
    const monthly = billingCycle === "annual" && amount ? Math.round(amount / 12) : amount;
    return formatCurrency(monthly, currency, locale, isFxConverted);
  }, [isFree, isCustom, billingCycle, edition.monthlyPrice, edition.annualPrice, currency, locale, isFxConverted]);

  const annualText = useMemo(() => {
    if (isFree || isCustom || billingCycle !== "annual" || !edition.annualPrice) return null;
    return formatCurrency(edition.annualPrice, currency, locale, isFxConverted);
  }, [isFree, isCustom, billingCycle, edition.annualPrice, currency, locale, isFxConverted]);

  const ctaLabel = useMemo(
    () =>
      t(ctaKeyForCheckoutMode(edition.checkoutMode), {
        days: edition.trialDays ?? 14,
        price: priceText ?? "",
      }),
    [edition.checkoutMode, edition.trialDays, priceText, t],
  );

  const badgeLabel = badge ? t(`signup.plans.badge.${badge}`) : null;
  const reason = badge === RECOMMENDED_BADGE ? (reasons[0] ?? null) : null;
  const isRecommended = badge === RECOMMENDED_BADGE;

  const entrance = reduceMotion
    ? undefined
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.22, ease: [0.22, 0.8, 0.3, 1] as const, delay: index * 0.04 },
      };

  return (
    <motion.article
      {...entrance}
      className={`pcard ${isRecommended ? "rec" : ""} ${isSelected ? "sel" : ""}`}
    >
      {badgeLabel && <span className="badge">{badgeLabel}</span>}

      <div className="flex flex-col gap-1">
        <h3 className="text-[21px] font-bold text-[var(--ink)]">{edition.name}</h3>
        {edition.tagline && (
          <p className="line-clamp-2 min-h-[2.4em] text-[13.5px] leading-snug text-[var(--ink2)]">
            {edition.tagline}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-1.5">
        {isFree ? (
          <>
            <span className="text-[36px] font-extrabold leading-none text-[var(--ink)]">
              {t("signup.plans.price.free")}
            </span>
            <span className="text-[13.5px] text-[var(--ink2)]">
              {t("signup.plans.price.forever")}
            </span>
          </>
        ) : isCustom ? (
          <span className="text-[30px] font-extrabold leading-none text-[var(--ink)]">
            {t("signup.plans.price.custom")}
          </span>
        ) : (
          <>
            <span className="text-[34px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
              {priceText}
            </span>
            <span className="text-[13.5px] text-[var(--ink2)]">
              /{t("signup.plans.price.perMonth")}
            </span>
          </>
        )}
      </div>

      <div className="mt-1.5 flex min-h-[1.25rem] flex-wrap items-center gap-2 text-[12.5px] text-[var(--ink3)]">
        {annualText && (
          <span className="font-semibold text-[var(--lime-text)] tabular-nums">
            {t("signup.plans.price.perYear", { price: annualText })}
          </span>
        )}
        {!isFree && !isCustom && isFxConverted && (
          <span title={t("signup.plans.price.approxTooltip")}>
            {t("signup.plans.price.approx")}
          </span>
        )}
      </div>

      {reason && (
        <p className="mt-2 inline-flex items-start gap-1.5 text-[12.5px] leading-snug text-[var(--lime-text)]">
          <Check size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{reason}</span>
        </p>
      )}

      <ul className="mt-5 flex-1 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        {edition.topFeatures.map((feat, i) => (
          <FeatureRow key={`${edition.id}-f-${i}`} feature={feat} />
        ))}
      </ul>

      <div className="mt-6 pt-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => onSelect(edition, billingCycle)}
          className={`h-12 w-full rounded-[14px] text-[15px] font-semibold ${
            isRecommended || isSelected
              ? "campus-lime-btn"
              : "campus-ghost-btn"
          }`}
        >
          {ctaLabel}
        </Button>
      </div>
    </motion.article>
  );
}

function FeatureRow({ feature }: { feature: PublicFeature }) {
  const { t, language } = useI18n();
  const displayLabel =
    (language === "ar" ? feature.displayLabelAr : feature.displayLabelEn) ??
    feature.displayLabelEn ??
    null;

  let text: string | null = displayLabel ?? feature.name;

  if (feature.valueType === "Boolean") {
    if (feature.value !== "true" && feature.value !== "1") return null;
    text = displayLabel ?? feature.name;
  } else if (feature.valueType === "Numeric" && !displayLabel) {
    const num = parseInt(feature.value, 10);
    if (Number.isNaN(num) || num === 0) return null;
    text = `${feature.name}: ${num === -1 ? t("signup.plans.feature.unlimited") : num.toLocaleString()}`;
  } else if (feature.valueType === "Text" && !displayLabel && !feature.value?.trim()) {
    return null;
  } else if (feature.valueType === "Text" && !displayLabel) {
    text = feature.value;
  }

  if (!text) return null;

  return (
    <li className="flex items-center gap-2.5 py-2.5 text-[13.5px] leading-snug text-[var(--ink2)]">
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[var(--line2)] text-[var(--lime-text)]">
        <Check size={11} strokeWidth={2.8} aria-hidden="true" />
      </span>
      <span className="tabular-nums">{text}</span>
    </li>
  );
}
