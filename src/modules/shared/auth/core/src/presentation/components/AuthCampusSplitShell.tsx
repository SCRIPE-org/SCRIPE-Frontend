"use client";

import { useLayoutEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { cn } from "@core/common/utils";
import "../styles/auth-campus.css";
import { AuthCampusBackdrop, type AuthCampusScene } from "./AuthCampusBackdrop";
import { AuthCampusHero } from "./AuthCampusHero";
import { AuthCampusPanelHeader } from "./AuthCampusPanelHeader";
import { AuthCampusLegalFooter } from "./AuthCampusLegalFooter";

export interface AuthCampusSplitShellProps {
  scene: AuthCampusScene;
  mode: "platform" | "tenant";
  logoSrc?: string;
  companyName?: string;
  headline?: string | null;
  subtitle?: string | null;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  securityPolicyUrl?: string | null;
  /** Compact height-hugging mode for secondary method states; triggers WAAPI height glide. */
  compact?: boolean;
  /** Optional key identifying the active panel state so WAAPI glides between states smoothly. */
  stateKey?: string;
  /** Optional extra content rendered inside the frosted panel after header/body, before footer. */
  overlay?: React.ReactNode;
  className?: string;
  panelClassName?: string;
  children: React.ReactNode;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Full 2-column Auth Campus split shell uniting the photographic backdrop,
 * monumental left hero, frosted panel, identity/toggle header, and legal footer.
 */
export function AuthCampusSplitShell({
  scene,
  mode,
  logoSrc,
  companyName,
  headline,
  subtitle,
  termsOfServiceUrl,
  privacyPolicyUrl,
  securityPolicyUrl,
  compact = false,
  stateKey,
  overlay,
  className,
  panelClassName,
  children,
}: AuthCampusSplitShellProps) {
  const { direction } = useI18n();
  const { resolvedTheme } = useTheme();
  const panelRef = useRef<HTMLElement | null>(null);
  const lastHeightRef = useRef<number | null>(null);
  const lastTransitionKeyRef = useRef<string>(`${compact}:${stateKey ?? ""}`);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const currentKey = `${compact}:${stateKey ?? ""}`;
    const prevHeight = lastHeightRef.current;
    const nextHeight = panel.getBoundingClientRect().height;
    const keyChanged = currentKey !== lastTransitionKeyRef.current;

    lastTransitionKeyRef.current = currentKey;
    lastHeightRef.current = nextHeight;

    if (
      !keyChanged ||
      prevHeight === null ||
      Math.abs(nextHeight - prevHeight) < 2 ||
      prefersReducedMotion() ||
      typeof panel.animate !== "function"
    ) {
      return;
    }

    const animation = panel.animate(
      [{ height: `${prevHeight}px` }, { height: `${nextHeight}px` }],
      {
        duration: 280,
        easing: "cubic-bezier(0.22, 0.8, 0.3, 1)",
      },
    );

    return () => {
      animation.cancel();
    };
  }, [compact, stateKey]);

  return (
    <div
      data-auth-campus=""
      data-auth-mode={mode}
      data-theme={resolvedTheme}
      dir={direction}
      className={cn("screen auth-campus-fixed", className)}
    >
      <AuthCampusBackdrop scene={scene} />

      <AuthCampusHero
        mode={mode}
        logoSrc={logoSrc}
        companyName={companyName}
        headline={headline}
        subtitle={subtitle}
      />

      <main
        ref={panelRef}
        className={cn(
          "auth-campus-panel panel login-panel",
          compact && "compact",
          panelClassName,
        )}
      >
        <AuthCampusPanelHeader
          mode={mode}
          logoSrc={logoSrc}
          companyName={companyName}
        />

        {children}

        <AuthCampusLegalFooter
          isPlatformMode={mode === "platform"}
          termsOfServiceUrl={termsOfServiceUrl}
          privacyPolicyUrl={privacyPolicyUrl}
          securityPolicyUrl={securityPolicyUrl}
        />

        {overlay}
      </main>
    </div>
  );
}
