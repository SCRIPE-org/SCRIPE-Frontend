"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@core/providers/theme-provider";
import type { Language } from "@core/providers/i18n-provider";
import { ar as bakeoffAr, en as bakeoffEn } from "../../../locales";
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

type NestedDict = Record<string, unknown>;

function lookupNestedKey(dict: NestedDict, key: string): string | null {
  const segments = key.split(".");
  let current: unknown = dict;
  for (const seg of segments) {
    if (
      current !== null &&
      typeof current === "object" &&
      Object.prototype.hasOwnProperty.call(current, seg)
    ) {
      current = (current as NestedDict)[seg];
    } else {
      return null;
    }
  }
  return typeof current === "string" ? current : null;
}

function countSkeletonDomNodes(root: Element): number {
  const skeletonRoots = root.querySelectorAll("[data-poc-skeleton]");
  const counted = new Set<Element>();
  for (const skeletonRoot of skeletonRoots) {
    counted.add(skeletonRoot);
    for (const descendant of skeletonRoot.querySelectorAll("*")) {
      counted.add(descendant);
    }
  }
  return counted.size;
}

/**
 * MVVM ViewModel managing contender selection, lifecycle state transitions,
 * preview-scoped theme/direction/reduced-motion toggles, and live DOM accessibility telemetry.
 */
export function useSkeletonBakeoffViewModel(initial: BakeoffInitialParams = {}) {
  const { resolvedTheme } = useTheme();
  const { language: appLanguage, tb: appTb } = useBakeoffLocale();

  const [contender, setContender] = useState<BakeoffContenderId>(initial.contender ?? "a");
  const [surface, setSurface] = useState<BakeoffSurfaceId>(initial.surface ?? "all");
  const [lifecycleState, setLifecycleState] = useState<BakeoffLifecycleState>(
    initial.state ?? "initial_loading",
  );
  const [density, setDensity] = useState<BakeoffDensity>(initial.density ?? "standard");
  const [reducedMotion, setReducedMotion] = useState<boolean>(initial.reducedMotion ?? false);
  const [themeOverride, setThemeOverride] = useState<"light" | "dark" | null>(null);
  const [languageOverride, setLanguageOverride] = useState<Language | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<BakeoffTelemetrySnapshot>({
    domNodes: 0,
    ariaBusyCount: 0,
    ariaLiveCount: 0,
    ariaHiddenCount: 0,
    inertCount: 0,
  });

  const activeTheme: "light" | "dark" =
    themeOverride ?? (resolvedTheme === "dark" ? "dark" : "light");
  const language: Language = languageOverride ?? appLanguage;
  const direction: "ltr" | "rtl" = language === "ar" ? "rtl" : "ltr";

  const tb = useMemo(() => {
    const activeDict = (language === "ar" ? bakeoffAr : bakeoffEn) as unknown as NestedDict;
    return (key: string): string => {
      const resolved = lookupNestedKey(activeDict, key);
      if (resolved !== null) return resolved;
      const fallback = lookupNestedKey(bakeoffEn as unknown as NestedDict, key);
      if (fallback !== null) return fallback;
      return appTb(key);
    };
  }, [language, appTb]);

  const pickLabel = useCallback(
    (enText: string, arText: string, overrideLang?: Language): string => {
      const lang = overrideLang ?? language;
      return lang === "ar" ? arText : enText;
    },
    [language],
  );

  const surfaceStageRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPendingSimulation = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelPendingSimulation();
    };
  }, [cancelPendingSimulation]);

  const refreshTelemetry = useCallback(() => {
    const root = surfaceStageRef.current;
    if (!root) return;
    const next: BakeoffTelemetrySnapshot = {
      domNodes: countSkeletonDomNodes(root),
      ariaBusyCount: root.querySelectorAll('[aria-busy="true"]').length,
      ariaLiveCount: root.querySelectorAll("[aria-live]").length,
      ariaHiddenCount: root.querySelectorAll('[aria-hidden="true"]').length,
      inertCount: root.querySelectorAll("[inert]").length,
    };
    setTelemetry((prev) =>
      prev.domNodes === next.domNodes &&
      prev.ariaBusyCount === next.ariaBusyCount &&
      prev.ariaLiveCount === next.ariaLiveCount &&
      prev.ariaHiddenCount === next.ariaHiddenCount &&
      prev.inertCount === next.inertCount
        ? prev
        : next,
    );
  }, []);

  useEffect(() => {
    let raf = window.requestAnimationFrame(() => {
      refreshTelemetry();
    });
    const stageNode = surfaceStageRef.current;
    let observer: MutationObserver | null = null;

    if (stageNode && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(() => {
          refreshTelemetry();
        });
      });
      observer.observe(stageNode, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-poc-skeleton", "aria-busy", "aria-live", "aria-hidden", "inert"],
      });
    }

    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [contender, surface, lifecycleState, density, reducedMotion, language, refreshTelemetry]);

  const handleLifecycleStateChange = useCallback(
    (next: BakeoffLifecycleState) => {
      cancelPendingSimulation();
      setLifecycleState(next);
    },
    [cancelPendingSimulation],
  );

  const simulateLoadTransition = useCallback(() => {
    cancelPendingSimulation();
    setLifecycleState("initial_loading");
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setLifecycleState("ready");
    }, 600);
  }, [cancelPendingSimulation]);

  const handleToggleTheme = useCallback(() => {
    setThemeOverride((prev) => {
      const current = prev ?? (resolvedTheme === "dark" ? "dark" : "light");
      return current === "dark" ? "light" : "dark";
    });
  }, [resolvedTheme]);

  const handleToggleDirection = useCallback(() => {
    setLanguageOverride((prev) => {
      const current = prev ?? appLanguage;
      return current === "ar" ? "en" : "ar";
    });
  }, [appLanguage]);

  const handleToggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const isLoading = lifecycleState === "initial_loading";

  return {
    contender,
    setContender,
    surface,
    setSurface,
    lifecycleState,
    setLifecycleState: handleLifecycleStateChange,
    handleLifecycleStateChange,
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
    themeOverride,
    language,
    direction,
    tb,
    pickLabel,
  };
}
