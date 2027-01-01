"use client";

import { useEffect, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Read once for imperative actions that do not need a persistent listener. */
export function readEffectiveReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (document.documentElement.dataset.reducedMotion === "true") {
    return true;
  }
  return Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY).matches);
}

/**
 * Returns `true` whenever reduced motion is requested via either the OS
 * `prefers-reduced-motion: reduce` media query or the in-app
 * `<html data-reduced-motion="true">` accessibility preference.
 */
export function useEffectiveReducedMotion(): boolean {
  const [shouldReduce, setShouldReduce] = useState<boolean>(readEffectiveReducedMotion);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const sync = () => setShouldReduce(readEffectiveReducedMotion());
    sync();

    const mediaQuery = window.matchMedia?.(REDUCED_MOTION_QUERY);
    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", sync);
      } else {
        mediaQuery.addListener?.(sync);
      }
    }

    const observer = typeof MutationObserver === "function" ? new MutationObserver(sync) : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduced-motion"],
    });

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === "function") {
          mediaQuery.removeEventListener("change", sync);
        } else {
          mediaQuery.removeListener?.(sync);
        }
      }
      observer?.disconnect();
    };
  }, []);

  return shouldReduce;
}
