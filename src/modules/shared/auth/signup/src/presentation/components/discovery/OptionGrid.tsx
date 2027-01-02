"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, Star } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { LIGHT_THEME } from "@core/ui/tokens/brand";
import { useSignupTheme } from "@core/providers/signup-theme";
import type { OnboardingAnswerOption } from "../../../domain/entities/OnboardingEntities";
import { DynamicIcon } from "./DynamicIcon";

interface OptionGridProps {
  /** Already visible + ranked by the viewmodel — render in the given order. */
  options: OnboardingAnswerOption[];
  /** Currently-selected values for the host question. */
  selectedValues: string[];
  /** Single-select questions show a radio-like affordance; multi show checks. */
  isSingleSelect: boolean;
  /** True when a multi question reached maxSelections (disables unselected tiles). */
  isMaxReached: boolean;
  /** The first multi-pick value, surfaced with a subtle "top" marker. Null otherwise. */
  topPriority: string | null;
  /** Localized "top priority" marker chip. */
  topLabel: string;
  /** Toggle handler — viewmodel owns single/multi semantics. */
  onToggle: (value: string) => void;
}

/**
 * Auth Campus Discovery option cards (`.dcard`).
 * Keeps Signal Lime gradient + dark ink contrast in both light and dark modes.
 */
export function OptionGrid({
  options,
  selectedValues,
  isSingleSelect,
  isMaxReached,
  topPriority,
  topLabel,
  onToggle,
}: OptionGridProps) {
  const { t } = useI18n();
  const { tokens } = useSignupTheme();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const gridClass =
    options.length <= 3
      ? "disc-cards flex-col sm:flex-row"
      : "grid grid-cols-1 gap-4 mt-7 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div role="group" className={gridClass}>
      {options.map((option) => {
        const isSelected = selectedValues.includes(option.value);
        const isDisabled = isMaxReached && !isSelected;
        const isTop = !isSingleSelect && topPriority === option.value;

        return (
          <motion.button
            key={option.value}
            type="button"
            layout={prefersReducedMotion ? false : "position"}
            aria-pressed={isSelected}
            disabled={isDisabled}
            onClick={() => onToggle(option.value)}
            className={`dcard ${isSelected ? "sel" : ""} ${isDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            {isSelected && (
              <span
                aria-hidden="true"
                className="tick"
                style={{
                  background: LIGHT_THEME.gradientCta,
                  color: LIGHT_THEME.accentContrast,
                  borderColor: "rgb(198, 255, 0)",
                }}
              >
                <Check size={14} strokeWidth={3} />
              </span>
            )}

            <span className="dic" aria-hidden="true">
              <DynamicIcon name={option.iconKey} className="h-6 w-6" />
            </span>

            <h3>{option.label}</h3>

            <span className="drule" aria-hidden="true" />

            {option.sublabel && <p>{option.sublabel}</p>}

            {!isSingleSelect && (
              <span
                aria-hidden={!isTop}
                className="mt-3 inline-flex w-fit items-center gap-1 rounded-full border border-[var(--lime)] px-2 py-0.5 text-[11px] font-bold text-[var(--lime-text)] transition-opacity"
                style={{
                  opacity: isTop ? 1 : 0,
                  visibility: isTop ? "visible" : "hidden",
                }}
              >
                <Star size={10} strokeWidth={2.5} aria-hidden="true" />
                {topLabel}
              </span>
            )}

            <span className="dfoot" style={{ color: tokens.inkMuted }}>
              {isSelected ? (
                <span className="selpill">{t("signup.discovery.stage.selected")}</span>
              ) : (
                <>
                  <span className="radio" aria-hidden="true" />
                  <span>{t("signup.discovery.stage.select")}</span>
                </>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export default OptionGrid;
