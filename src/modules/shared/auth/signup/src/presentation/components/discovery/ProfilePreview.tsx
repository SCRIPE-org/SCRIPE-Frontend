"use client";

import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Star } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { OnboardingQuestion } from "../../../domain/entities/OnboardingEntities";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

interface ProfileLine {
  questionKey: string;
  questionLabel: string;
  values: { value: string; label: string }[];
  isMulti: boolean;
}

interface ProfilePreviewProps {
  /** Visible questions (ordered) — used to resolve labels + grouping. */
  questions: OnboardingQuestion[];
  /** questionKey -> selected option values. */
  answers: Record<string, string[]>;
  /** Kept for compatibility with callers. */
  variant?: "sidebar" | "inline";
}

/**
 * Right-rail `YOUR PROFILE` live summary card inside the Discovery campus panel.
 */
export function ProfilePreview({ questions, answers }: ProfilePreviewProps) {
  const { t } = useI18n();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const lines = useMemo<ProfileLine[]>(() => {
    return questions
      .map((q) => {
        const selected = answers[q.key] ?? [];
        if (selected.length === 0) return null;
        const byValue = new Map(q.options.map((o) => [o.value, o.label]));
        const values = selected.map((value) => ({
          value,
          label: byValue.get(value) ?? value,
        }));
        return {
          questionKey: q.key,
          questionLabel: q.label,
          values,
          isMulti: q.questionType === "multi_select",
        } satisfies ProfileLine;
      })
      .filter((l): l is ProfileLine => l !== null);
  }, [questions, answers]);

  const primaryPick = lines[0]?.values[0]?.label ?? null;

  return (
    <div aria-live="polite">
      <div className="profile-card">
        <img src={SCRIPE_MARK_SRC} alt="" width={34} height={34} />
        <div className="min-w-0">
          <div className="pn truncate">
            {primaryPick ?? t("signup.discovery.stage.profileEmpty")}
          </div>
          {primaryPick && (
            <div className="ps">{t("signup.discovery.stage.selected")}</div>
          )}
        </div>
        {primaryPick && (
          <span className="pt" aria-hidden="true">
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
        )}
      </div>

      {lines.length > 1 && (
        <div className="mt-4 flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {lines.slice(1).map((line) => (
              <motion.div
                key={line.questionKey}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                className="flex flex-col gap-1.5"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink3)]">
                  {line.questionLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {line.values.map((v, i) => {
                    const isTop = line.isMulti && i === 0;
                    return (
                      <span
                        key={v.value}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--line2)] bg-white/5 px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                      >
                        {isTop && (
                          <Star
                            size={10}
                            className="text-[var(--lime-text)]"
                            aria-hidden="true"
                          />
                        )}
                        {v.label}
                      </span>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default ProfilePreview;
