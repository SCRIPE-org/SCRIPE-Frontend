"use client";

import type { ReactNode } from "react";
import type { TenantBranding } from "@modules/auth/core/domain/entities/TenantBranding";
import type {
  LoginLayout,
  SlotConfig,
} from "@modules/auth/core/domain/entities/LoginBrandingTypes";
import { VaultLayout } from "./layouts/VaultLayout";

const EMPTY_SLOT_CONFIG: SlotConfig = { _schemaVersion: 1, slots: {} };

/**
 * LoginLayoutRouterProps defines the configuration properties and visual slots
 * passed by `LoginView` and preview surfaces into the single governed Auth Shell.
 */
export interface LoginLayoutRouterProps {
  /** Legacy layout selector retained for caller compatibility; runtime renders the neutral Auth Shell. */
  layout?: LoginLayout;
  /** Legacy slot configuration retained for caller compatibility; freeform slots are suppressed at runtime. */
  slotConfig?: SlotConfig;
  /** Legacy branding JSON retained for caller compatibility; freeform canvas dispatch is retired. */
  loginBrandingJson?: string | null;
  branding: TenantBranding | null;
  formContent: ReactNode;
  topActions: ReactNode;
  footer: ReactNode;
  /** Legacy footer slot retained for caller compatibility; suppressed at runtime. */
  footerSlot?: ReactNode;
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
 * Runtime authentication and preview surfaces always render one governed, responsive
 * showroom split-panel Auth Shell (`VaultLayout`) with empty slot overrides so legacy
 * `canvasMode: "builder"` payloads, `slotConfigJson` freeform blocks, and historical
 * multi-template layout keys gracefully degrade without executing arbitrary block views.
 * Legacy layout/builder files remain on disk pending `SCRIPE-825 -> 833 -> 834`.
 */
export function LoginLayoutRouter({
  branding,
  formContent,
  topActions,
  footer,
  logoSrc,
  logoAlt,
  companyName,
  direction,
  loginStep,
  t,
}: LoginLayoutRouterProps) {
  return (
    <div data-auth-shell="neutral" className="min-h-[100dvh] w-full">
      <VaultLayout
        branding={branding}
        slotConfig={EMPTY_SLOT_CONFIG}
        formContent={formContent}
        topActions={topActions}
        footer={footer}
        footerSlot={null}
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
