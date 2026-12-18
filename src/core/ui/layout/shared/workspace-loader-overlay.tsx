"use client";

/**
 * WorkspaceLoaderOverlay
 *
 * Shell-neutral full-screen workspace launch overlay shared across `/hub`,
 * Legacy Nexus, and the Adaptive shell without coupling to `layout/nexus/*`.
 */

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { cn } from "@core/common/utils";

export interface WorkspaceLoaderOverlayProps {
  show: boolean;
  workspaceName?: string;
  workspaceAbbr?: string;
  /** Legacy accent passthrough — kept for API stability, tokens drive workspace hue. */
  accentColor?: string | null;
  /** Called after the exit animation finishes so the parent can clean up. */
  onExited?: () => void;
}

type Phase = "idle" | "entering" | "visible" | "exiting";

const ENTER_MS = 180;
const EXIT_MS = 200;

function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const mediaMatch =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const attrMatch =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-reduced-motion") === "true";
  return mediaMatch || attrMatch;
}

function useShellReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}

export function WorkspaceLoaderOverlay({
  show,
  workspaceName,
  workspaceAbbr,
  onExited,
}: WorkspaceLoaderOverlayProps) {
  const { t } = useI18n();
  const reducedMotion = useShellReducedMotion();
  const [phase, setPhase] = useState<Phase>(show ? "entering" : "idle");
  const [prevShow, setPrevShow] = useState(show);
  const onExitedRef = useRef(onExited);

  useEffect(() => {
    onExitedRef.current = onExited;
  }, [onExited]);

  if (show !== prevShow) {
    setPrevShow(show);
    if (show) {
      setPhase("entering");
    } else if (phase !== "idle") {
      setPhase("exiting");
    }
  }

  useEffect(() => {
    if (phase === "entering") {
      const enterTimer = setTimeout(() => {
        setPhase("visible");
      }, ENTER_MS);
      return () => clearTimeout(enterTimer);
    }
    if (phase === "exiting") {
      const exitTimer = setTimeout(() => {
        setPhase("idle");
        onExitedRef.current?.();
      }, EXIT_MS);
      return () => clearTimeout(exitTimer);
    }
    return undefined;
  }, [phase]);

  const displayName = workspaceName ?? t("common.loading");
  const abbr = workspaceAbbr ?? displayName.slice(0, 2).toUpperCase();

  if (phase === "idle") return null;

  const isExiting = phase === "exiting";
  const scale = phase === "entering" && !reducedMotion ? 0.96 : 1;

  return (
    <output
      id="nexus-workspace-loader"
      data-testid="nexus-workspace-loader"
      data-phase={phase}
      aria-busy={!isExiting}
      aria-live="polite"
      aria-label={t("shell.workspaceLoader.launchingNamed", { name: displayName })}
      className={cn(
        "fixed inset-0 z-modal flex flex-col items-center justify-center bg-nx-ground",
        "transition-opacity motion-reduce:transition-none",
        isExiting
          ? "pointer-events-none opacity-0 duration-nx-standard ease-nx-exit"
          : "opacity-100 duration-nx-standard ease-nx-enter",
      )}
    >
      <div
        className="flex flex-col items-center gap-5 transition-transform duration-nx-standard ease-nx-enter motion-reduce:transition-none"
        style={{ transform: `scale(${scale})` }}
      >
        <div
          aria-hidden="true"
          className="flex h-20 w-20 items-center justify-center rounded-full border border-nx-accent bg-nx-accent-wash text-2xl font-semibold tracking-tight text-nx-accent shadow-nx-glow"
        >
          {abbr}
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
            {t("shell.workspaceLoader.launching")}
          </span>
          <span className="text-balance text-xl font-bold leading-tight tracking-tight text-nx-ink">
            {displayName}
          </span>
        </div>

        <span aria-hidden="true">
          <LoadingSpinner size="sm" showText={false} className="min-h-0 py-0" />
        </span>
      </div>
    </output>
  );
}
