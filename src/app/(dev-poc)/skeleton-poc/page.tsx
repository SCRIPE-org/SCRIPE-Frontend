import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import { notFound } from "next/navigation";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
  BakeoffSurfaceId,
} from "@modules/dev-poc/skeleton-bakeoff";

export const dynamic = "force-dynamic";

const SkeletonBakeoffView = nextDynamic(() =>
  import("@modules/dev-poc/skeleton-bakeoff").then((mod) => ({
    default: mod.SkeletonBakeoffView,
  })),
);

export const metadata: Metadata = {
  title: "Skeleton Library Bakeoff PoC",
  description: "Isolated empirical skeleton bakeoff harness for UX-DEC-01.",
};

interface SkeletonPocPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function pickParam<T extends string>(
  raw: string | string[] | undefined,
  allowed: readonly T[],
): T | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

/**
 * Server entrypoint for the isolated dev-only skeleton bakeoff PoC (`/skeleton-poc`).
 */
export default async function SkeletonPocPage({ searchParams }: SkeletonPocPageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const params = searchParams ? await searchParams : {};
  const initial = {
    contender: pickParam<BakeoffContenderId>(params.contender, ["a", "b", "c"]),
    surface: pickParam<BakeoffSurfaceId>(params.surface, [
      "all",
      "fls-table",
      "crm-kanban",
      "venue-calendar",
      "dashboard-charts",
      "custom-field-form",
      "detail-sheet",
      "shell-cold-load",
    ]),
    state: pickParam<BakeoffLifecycleState>(params.state, [
      "initial_loading",
      "ready",
      "background_refresh",
      "confirmed_empty",
      "error",
    ]),
    density: pickParam<BakeoffDensity>(params.density, ["compact", "standard", "comfortable"]),
    reducedMotion: params.motion === "reduce",
  };

  return <SkeletonBakeoffView initial={initial} />;
}
