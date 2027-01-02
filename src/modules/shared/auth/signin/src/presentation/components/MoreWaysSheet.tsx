"use client";

import { useEffect, useRef } from "react";
import {
  ChevronRight,
  Fingerprint,
  Link2,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { BrandIcon } from "@core/ui/brand-icons";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import {
  getInstitutionInitials,
  isDefaultPlatformLogo,
} from "@modules/auth/core";
import type { SsoProvider } from "@modules/auth/core/domain/entities/SsoProvider";
import type { RememberedAuthMethod } from "../utils/authMethodStorage";

export interface MoreWaysSheetProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  isPlatformMode: boolean;
  companyName?: string;
  logoSrc?: string;
  overflowProviders: SsoProvider[];
  lastUsedMethod?: RememberedAuthMethod | null;
  onSelectProvider: (providerId: string, protocol?: string) => void;
  onSelectPasskey: () => void;
  onSelectMagicLink: () => void;
  onSelectPhoneOtp: () => void;
  onSelectQrLogin: () => void;
  onSelectEnterpriseSso: () => void;
}

function SheetProviderRow({
  provider,
  onClick,
}: {
  provider: SsoProvider;
  onClick: () => void;
}) {
  const resolvedIconUrl = useResolvedFileUrl(provider.iconUrl);
  return (
    <button type="button" className="sheet-row" onClick={onClick}>
      <span className="sheet-ic">
        {provider.iconUrl && resolvedIconUrl ? (
          <img
            src={resolvedIconUrl}
            alt=""
            className="h-5 w-5 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <BrandIcon slug={provider.slug} name={provider.name} protocol={provider.protocol} />
        )}
      </span>
      <span className="sheet-lbl">{provider.buttonLabel || provider.name}</span>
      <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
    </button>
  );
}

/**
 * Accessible grouped modal sheet inside the Auth Campus login panel.
 * Houses overflow Social providers (>2), Passwordless methods, and Enterprise SSO.
 */
export function MoreWaysSheet({
  open,
  onClose,
  triggerRef,
  isPlatformMode,
  companyName,
  logoSrc,
  overflowProviders,
  lastUsedMethod = null,
  onSelectProvider,
  onSelectPasskey,
  onSelectMagicLink,
  onSelectPhoneOtp,
  onSelectQrLogin,
  onSelectEnterpriseSso,
}: MoreWaysSheetProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const timer = window.setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef?.current?.focus();
    }
    return undefined;
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayName = (companyName ?? "").trim();
  const useTenantCrest = !isPlatformMode && !isDefaultPlatformLogo(logoSrc);

  return (
    <div className="sheet-wrap" data-testid="more-ways-sheet">
      <button
        type="button"
        className="sheet-backdrop sheet-backdrop-btn"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-ways-title"
      >
        <div className="sheet-head">
          <div>
            <h2 id="more-ways-title">{t("signinCampus.moreWays.title")}</h2>
            <p>{t("signinCampus.moreWays.subtitle")}</p>
          </div>
          <Button
            ref={closeBtnRef}
            type="button"
            variant="ghost"
            size="icon"
            className="circle-btn sheet-close"
            onClick={onClose}
            aria-label={t("signinCampus.moreWays.close")}
          >
            <X className="ic h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {overflowProviders.length > 0 && (
          <>
            <div className="sheet-group">{t("signinCampus.moreWays.groupSocial")}</div>
            {overflowProviders.map((provider) => (
              <SheetProviderRow
                key={provider.id}
                provider={provider}
                onClick={() => {
                  onClose();
                  onSelectProvider(provider.id, provider.protocol);
                }}
              />
            ))}
          </>
        )}

        <div className="sheet-group">{t("signinCampus.moreWays.groupPasswordless")}</div>

        <button
          type="button"
          className="sheet-row"
          data-testid="more-ways-passkey"
          onClick={() => {
            onClose();
            onSelectPasskey();
          }}
        >
          <span className="sheet-ic lime">
            <Fingerprint className="ic" aria-hidden="true" />
          </span>
          <span className="sheet-lbl">{t("signinCampus.moreWays.passkey")}</span>
          {lastUsedMethod === "passkey" && (
            <span className="idp-last">{t("signinCampus.moreWays.lastUsed")}</span>
          )}
          <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="sheet-row"
          data-testid="more-ways-magic"
          onClick={() => {
            onClose();
            onSelectMagicLink();
          }}
        >
          <span className="sheet-ic lime">
            <Link2 className="ic" aria-hidden="true" />
          </span>
          <span className="sheet-lbl">{t("signinCampus.moreWays.magicLink")}</span>
          {lastUsedMethod === "magic" && (
            <span className="idp-last">{t("signinCampus.moreWays.lastUsed")}</span>
          )}
          <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="sheet-row"
          data-testid="more-ways-phone"
          onClick={() => {
            onClose();
            onSelectPhoneOtp();
          }}
        >
          <span className="sheet-ic lime">
            <Smartphone className="ic" aria-hidden="true" />
          </span>
          <span className="sheet-lbl">{t("signinCampus.moreWays.phone")}</span>
          {lastUsedMethod === "phone" && (
            <span className="idp-last">{t("signinCampus.moreWays.lastUsed")}</span>
          )}
          <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="sheet-row"
          data-testid="more-ways-qr"
          onClick={() => {
            onClose();
            onSelectQrLogin();
          }}
        >
          <span className="sheet-ic lime">
            <QrCode className="ic" aria-hidden="true" />
          </span>
          <span className="sheet-lbl">{t("signinCampus.moreWays.qrCode")}</span>
          {lastUsedMethod === "qr" && (
            <span className="idp-last">{t("signinCampus.moreWays.lastUsed")}</span>
          )}
          <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
        </button>

        <div className="sheet-group">{t("signinCampus.moreWays.groupEnterprise")}</div>

        <button
          type="button"
          className="sheet-row sheet-row-sso"
          data-testid="more-ways-enterprise-sso"
          onClick={() => {
            onClose();
            onSelectEnterpriseSso();
          }}
        >
          <span className="sheet-ic sheet-ic-crest">
            {isPlatformMode ? (
              <ShieldCheck className="ic" aria-hidden="true" />
            ) : useTenantCrest ? (
              <img src={logoSrc} alt="" />
            ) : (
              <span className="text-[11px] font-bold">
                {getInstitutionInitials(displayName || "OR")}
              </span>
            )}
          </span>
          <span className="sheet-meta">
            <span className="sheet-lbl">{t("signinCampus.moreWays.enterpriseSso")}</span>
            <span className="sheet-sub">
              {isPlatformMode
                ? t("signinCampus.moreWays.findOrg")
                : displayName || t("signinCampus.moreWays.findOrg")}
            </span>
          </span>
          {lastUsedMethod === "sso" && (
            <span className="idp-last">{t("signinCampus.moreWays.lastUsed")}</span>
          )}
          <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
