"use client";

import { useEffect } from "react";
import "../styles/auth-campus.css";

export type AuthCampusScene =
  | "login"
  | "forgot"
  | "landing"
  | "discovery"
  | "plans"
  | "account"
  | "verify"
  | "workspace"
  | "review"
  | "success"
  | "legal"
  | "lifecycle";

export interface AuthCampusBackdropProps {
  /** Selects the focal crop and scrim tuning for the active auth screen. */
  scene: AuthCampusScene;
}

const DAY_READY_CLASS = "auth-day-ready";

/**
 * Fixed Night/Day campus photographic backdrop with per-scene focal crops.
 * Preloads the Day campus image during browser idle time after first paint
 * (or immediately in light theme via CSS) by adding `html.auth-day-ready`.
 */
export function AuthCampusBackdrop({ scene }: AuthCampusBackdropProps) {
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains(DAY_READY_CLASS)) return;

    const markReady = () => {
      root.classList.add(DAY_READY_CLASS);
    };

    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(markReady, { timeout: 2500 });
      return () => {
        if (typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(handle);
        }
      };
    }

    const timer = window.setTimeout(markReady, 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className="auth-campus-stage"
      data-campus-scene={scene}
      aria-hidden="true"
    >
      <div className="auth-campus-bg-day" />
      <div className="auth-campus-bg-night" />
      <div className="auth-campus-scrim" />
    </div>
  );
}
