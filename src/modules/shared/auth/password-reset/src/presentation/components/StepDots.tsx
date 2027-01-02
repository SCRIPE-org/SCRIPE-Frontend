"use client";

import * as React from "react";
import { cn } from "@core/common/utils";

interface StepDotsProps {
  current: number;
  total: number;
}

/**
 * Compact Auth Campus progress dots tracking recovery journey stage.
 */
export function StepDots({ current, total }: StepDotsProps) {
  return (
    <div className="recovery-dots" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "recovery-dot",
            i === current - 1 && "active",
            i < current - 1 && "done",
          )}
        />
      ))}
    </div>
  );
}
