"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@core/common/utils";

export type StepperStepStatus = "complete" | "active" | "pending";

export interface HorizontalStepperItem {
  readonly key: string;
  readonly label: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly disabled?: boolean;
}

export interface HorizontalStepperProps {
  readonly steps: readonly HorizontalStepperItem[];
  readonly activeIndex: number;
  /** Optional click handler allowing navigation to completed (or explicitly enabled) steps. */
  readonly onStepSelect?: (index: number) => void;
  /** Allow clicking future steps too (default `false` — only completed steps are clickable). */
  readonly allowForwardNavigation?: boolean;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly testId?: string;
}

/**
 * Reusable numbered horizontal wizard stepper with complete/active/pending states,
 * RTL-safe connectors, clickable completed steps, and compact mobile layout.
 */
export function HorizontalStepper({
  steps,
  activeIndex,
  onStepSelect,
  allowForwardNavigation = false,
  ariaLabel,
  className,
  testId,
}: HorizontalStepperProps) {
  if (!steps || steps.length === 0) return null;

  const clampedActive = Math.max(0, Math.min(steps.length - 1, activeIndex));
  const currentStep = steps[clampedActive];

  return (
    <nav aria-label={ariaLabel} data-testid={testId} className={cn("w-full", className)}>
      {/* Compact mobile summary */}
      <div className="mb-2 flex items-center justify-between gap-2 sm:hidden">
        <span className="text-xs font-semibold text-nx-ink">{currentStep.label}</span>
        <bdi dir="ltr" className="text-xs font-medium text-nx-ink-3 tabular-nums">
          {clampedActive + 1} / {steps.length}
        </bdi>
      </div>
      <div className="flex gap-1.5 sm:hidden" aria-hidden="true">
        {steps.map((step, idx) => (
          <span
            key={step.key}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-nx-standard motion-reduce:transition-none",
              idx <= clampedActive ? "bg-nx-accent dark:bg-nx-accent-fill" : "bg-nx-raised",
            )}
          />
        ))}
      </div>

      {/* Desktop horizontal step rail */}
      <ol className="m-0 hidden list-none items-start gap-2 p-0 sm:flex">
        {steps.map((step, idx) => {
          const status: StepperStepStatus =
            idx < clampedActive ? "complete" : idx === clampedActive ? "active" : "pending";
          const canNavigate =
            Boolean(onStepSelect) &&
            !step.disabled &&
            (status === "complete" || (allowForwardNavigation && status === "pending"));

          const node = (
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                  status === "complete" &&
                    "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:border-success/40 dark:bg-success/15 dark:text-success",
                  status === "active" &&
                    "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_85%,var(--nx-accent))] bg-nx-accent-fill text-nx-on-fill ring-4 ring-[color:color-mix(in_srgb,var(--nx-accent-fill)_24%,transparent)] dark:border-nx-accent-fill",
                  status === "pending" && "border-nx-line-hi bg-nx-raised text-nx-ink-3",
                )}
              >
                {status === "complete" ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </span>
              <div className="min-w-0 text-start">
                <div
                  className={cn(
                    "truncate text-xs font-semibold leading-tight",
                    status === "pending" ? "text-nx-ink-3" : "text-nx-ink",
                  )}
                >
                  {step.label}
                </div>
                {step.description && (
                  <div className="mt-0.5 truncate text-[11px] leading-tight text-nx-ink-3">
                    {step.description}
                  </div>
                )}
              </div>
            </div>
          );

          return (
            <li
              key={step.key}
              aria-current={status === "active" ? "step" : undefined}
              className="flex min-w-0 flex-1 items-center gap-2"
            >
              {canNavigate ? (
                <button
                  type="button"
                  onClick={() => onStepSelect?.(idx)}
                  className="min-w-0 cursor-pointer rounded-nx-md px-1.5 py-1 -mx-1.5 transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
                >
                  {node}
                </button>
              ) : (
                <div className="min-w-0 py-1">{node}</div>
              )}

              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-px min-w-4 flex-1 transition-colors duration-nx-standard motion-reduce:transition-none",
                    idx < clampedActive ? "bg-nx-accent" : "bg-nx-line",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
