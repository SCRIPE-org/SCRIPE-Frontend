"use client";

import { Card, CardContent } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import type { BakeoffContenderId, BakeoffTelemetrySnapshot } from "../types/bakeoff-types";

/** Props for the live empirical telemetry summary bar. */
export interface BakeoffComparisonMatrixProps {
  contender: BakeoffContenderId;
  telemetry: BakeoffTelemetrySnapshot;
  tb: (key: string) => string;
}

/**
 * Displays live DOM node, ARIA live-region, aria-hidden, and inert counts alongside
 * the selected contender identity inside the bakeoff harness.
 */
export function BakeoffComparisonMatrix({
  contender,
  telemetry,
  tb,
}: BakeoffComparisonMatrixProps) {
  const metrics = [
    { id: "dom", label: tb("skeletonBakeoff.telemetry.domNodes"), value: telemetry.domNodes },
    {
      id: "busy",
      label: tb("skeletonBakeoff.telemetry.ariaBusyNodes"),
      value: telemetry.ariaBusyCount,
    },
    {
      id: "live",
      label: tb("skeletonBakeoff.telemetry.ariaLiveNodes"),
      value: telemetry.ariaLiveCount,
    },
    {
      id: "hidden",
      label: tb("skeletonBakeoff.telemetry.ariaHiddenNodes"),
      value: telemetry.ariaHiddenCount,
    },
    { id: "inert", label: tb("skeletonBakeoff.telemetry.inertNodes"), value: telemetry.inertCount },
  ];

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="bakeoff-telemetry-bar">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-nx-ink">
            {tb("skeletonBakeoff.telemetry.title")}
          </span>
          <Badge variant="neutral" className="max-w-full whitespace-normal text-start">
            {tb(`skeletonBakeoff.contenders.${contender}.name`)}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {metrics.map((m) => (
            <div
              key={m.id}
              data-testid={`telemetry-${m.id}`}
              className="rounded-nx-md border border-nx-line bg-nx-raised px-3 py-2"
            >
              <div className="text-xs text-nx-ink-3">{m.label}</div>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-nx-ink">{m.value}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
