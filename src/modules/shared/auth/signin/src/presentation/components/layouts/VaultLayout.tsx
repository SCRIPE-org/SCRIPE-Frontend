/**
 * VaultLayout — Auth Campus split authentication layout.
 * Left: Night/Day campus photographic hero with platform or tenant crest identity.
 * Right: Frosted glass authentication panel with uniform 44px Lang/Theme toggles,
 * animated compact-mode height glide, and legal footer.
 */
"use client";

import { AuthCampusSplitShell } from "@modules/auth/core";
import "../../styles/signin-campus.css";
import type { LoginLayoutProps } from "./layout-types";

/**
 * Renders the Auth Campus split shell for sign-in and secondary auth method steps.
 * `topActions` (skip-to-content link) renders outside `.login-panel` so mobile/tablet
 * overflow rules never leave the skip link permanently visible inside the card.
 */
export function VaultLayout({
  branding,
  formContent,
  topActions,
  logoSrc,
  companyName,
  loginStep,
  isPlatformMode = false,
  termsOfServiceUrl = null,
  privacyPolicyUrl = null,
  compact,
  overlay,
}: LoginLayoutProps) {
  const isCompact = compact ?? loginStep !== "credentials";

  return (
    <>
      {topActions}
      <AuthCampusSplitShell
        scene="login"
        mode={isPlatformMode ? "platform" : "tenant"}
        logoSrc={logoSrc}
        companyName={companyName}
        headline={branding?.loginHeadline ?? null}
        subtitle={branding?.loginSubtitle ?? null}
        termsOfServiceUrl={termsOfServiceUrl}
        privacyPolicyUrl={privacyPolicyUrl}
        compact={isCompact}
        stateKey={loginStep}
        overlay={overlay}
      >
        <div className="login-stage">{formContent}</div>
      </AuthCampusSplitShell>
    </>
  );
}
