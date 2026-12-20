"use client";

import type { ReactNode } from "react";
import type { TenantBranding } from "@modules/auth/core/domain/entities/TenantBranding";
import type {
  LoginLayout,
  SlotConfig,
} from "@modules/auth/core/domain/entities/LoginBrandingTypes";
import { SplitRightLayout } from "./layouts";

/**
 * LoginLayoutRouterProps defines the configuration properties and visual slots
 * passed by `LoginView` and preview surfaces into the single governed Auth Shell.
 */
export interface LoginLayoutRouterProps {
  /** Legacy layout selector retained for caller compatibility; runtime renders the neutral Auth Shell. */
  layout?: LoginLayout;
  slotConfig: SlotConfig;
  /** Legacy branding JSON retained for caller compatibility; freeform canvas dispatch is retired. */
  loginBrandingJson?: string | null;
  branding: TenantBranding | null;
  formContent: ReactNode;
  topActions: ReactNode;
  footer: ReactNode;
  footerSlot: ReactNode;
  logoSrc: string;
  logoAlt: string;
  companyName: string;
  direction: string;
  loginStep: string;
  t: (key: string) => string;
}

/**
 * Governed single neutral responsive Auth Shell router (`SCRIPE-1113` / R2).
 *
 * Runtime authentication and preview surfaces always render one neutral, responsive
 * split-panel Auth Shell (`SplitRightLayout`). Legacy `canvasMode: "builder"` payloads,
 * `slotConfigJson` overrides, and historical multi-template layout keys gracefully
 * degrade here without executing freeform canvas positioning or crashing login.
 * Legacy layout/builder files remain on disk pending `SCRIPE-825 -> 833 -> 834`.
 */
export function LoginLayoutRouter({
  slotConfig,
  branding,
  formContent,
  topActions,
  footer,
  footerSlot,
  logoSrc,
  logoAlt,
  companyName,
  direction,
  loginStep,
  t,
}: LoginLayoutRouterProps) {
  return (
    <div data-auth-shell="neutral" className="min-h-[100dvh] w-full">
      <SplitRightLayout
        branding={branding}
        slotConfig={slotConfig}
        formContent={formContent}
        topActions={topActions}
        footer={footer}
        footerSlot={footerSlot}
        logoSrc={logoSrc}
        logoAlt={logoAlt}
        companyName={companyName}
        direction={direction}
        loginStep={loginStep}
        t={t}
      />
    </div>
  );
}
