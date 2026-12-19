import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { useSearchParams } from "@core/routing/navigation";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
  BakeoffSurfaceId,
} from "@modules/dev-poc/skeleton-bakeoff";

const SkeletonBakeoffView = dynamic(() =>
  import("@modules/dev-poc/skeleton-bakeoff").then((mod) => ({
    default: mod.SkeletonBakeoffView,
  })),
);

export const metadata: Metadata = {
  title: "Skeleton Library Bakeoff PoC",
  description: "Isolated empirical skeleton bakeoff harness for UX-DEC-01.",
};

function pickParam<T extends string>(
  raw: string | string[] | undefined,
  allowed: readonly T[],
): T | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export default function SkeletonPocPage() {
  const params = useSearchParams();
  const initial = {
    contender: pickParam<BakeoffContenderId>(params.get("contender") ?? undefined, ["a", "b", "c"]),
    surface: pickParam<BakeoffSurfaceId>(params.get("surface") ?? undefined, [
      "all",
      "fls-table",
      "crm-kanban",
      "venue-calendar",
      "dashboard-charts",
      "custom-field-form",
      "detail-sheet",
      "shell-cold-load",
    ]),
    state: pickParam<BakeoffLifecycleState>(params.get("state") ?? undefined, [
      "initial_loading",
      "ready",
      "background_refresh",
      "confirmed_empty",
      "error",
    ]),
    density: pickParam<BakeoffDensity>(params.get("density") ?? undefined, [
      "compact",
      "standard",
      "comfortable",
    ]),
    reducedMotion: params.get("motion") === "reduce",
  };

  return <SkeletonBakeoffView initial={initial} />;
}
