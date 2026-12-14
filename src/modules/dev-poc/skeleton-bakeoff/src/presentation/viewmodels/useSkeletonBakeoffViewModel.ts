"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useBakeoffLocale } from "../hooks/useBakeoffLocale";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
  BakeoffSurfaceId,
  BakeoffTelemetrySnapshot,
} from "../types/bakeoff-types";

/** Initial server-safe query parameters for deterministic SSR hydration. */
export interface BakeoffInitialParams {
  contender?: BakeoffContenderId;
  surface?: BakeoffSurfaceId;
  state?: BakeoffLifecycleState;
  density?: BakeoffDensity;
  reducedMotion?: boolean;
}

/**
 * MVVM ViewModel managing contender selection, lifecycle state transitions,
 * theme/direction/reduced-motion toggles, and live DOM accessibility telemetry.
 */
export function useSkeletonBakeoffViewModel(initial: BakeoffInitialParams = {}) {
  const { resolvedTheme, setTheme } = useTheme();
  const { language, direction, setLanguage, tb, pickLabel } = useBakeoffLocale();

  const [contender, setContender] = useState<BakeoffContenderId>(initial.contender ?? "a");
  const [surface, setSurface] = useState<BakeoffSurfaceId>(initial.surface ?? "all");
  const [lifecycleState, setLifecycleState] = useState<BakeoffLifecycleState>(
    initial.state ?? "initial_loading",
  );
  const [density, setDensity] = useState<BakeoffDensity>(initial.density ?? "standard");
  const [reducedMotion, setReducedMotion] = useState<boolean>(initial.reducedMotion ?? false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<BakeoffTelemetrySnapshot>({
    domNodes: 0,
    ariaBusyCount: 0,
    ariaLiveCount: 0,
    ariaHiddenCount: 0,
    inertCount: 0,
  });

  const surfaceStageRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const refreshTelemetry = useCallback(() => {
    const root = surfaceStageRef.current;
    if (!root) return;
    setTelemetry({
      domNodes: root.querySelectorAll("[data-poc-skeleton]").length,
      ariaBusyCount: root.querySelectorAll('[aria-busy="true"]').length,
      ariaLiveCount: root.querySelectorAll("[aria-live]").length,
      ariaHiddenCount: root.querySelectorAll('[aria-hidden="true"]').length,
      inertCount: root.querySelectorAll("[inert]").length,
    });
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      refreshTelemetry();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [contender, surface, lifecycleState, density, reducedMotion, language, refreshTelemetry]);

  const simulateLoadTransition = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setLifecycleState("initial_loading");
    timerRef.current = setTimeout(() => {
      setLifecycleState("ready");
    }, 600);
  }, []);

  const handleToggleTheme = useCallback(() => {
    const isDark = resolvedTheme === "dark";
    setTheme(isDark ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const handleToggleDirection = useCallback(() => {
    setLanguage(direction === "rtl" ? "en" : "ar");
  }, [direction, setLanguage]);

  const handleToggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const isLoading = lifecycleState === "initial_loading";
  const activeTheme: "light" | "dark" = resolvedTheme === "dark" ? "dark" : "light";

  return {
    contender,
    setContender,
    surface,
    setSurface,
    lifecycleState,
    setLifecycleState,
    density,
    setDensity,
    reducedMotion,
    handleToggleReducedMotion,
    drawerOpen,
    setDrawerOpen,
    telemetry,
    surfaceStageRef,
    simulateLoadTransition,
    handleToggleTheme,
    handleToggleDirection,
    isLoading,
    activeTheme,
    language,
    direction,
    tb,
    pickLabel,
  };
}
