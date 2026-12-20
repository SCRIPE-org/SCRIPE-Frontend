import { useState } from "react";
import { resolvePreviewCanvas, parsePreviewBranding } from "./login-preview/preview-branding";
import type { PreviewLayoutProps } from "./login-preview/layout-props";
import { useSearchParams } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { LanguageSwitcher } from "@core/ui/layout/common/language-switcher";
import { ThemeSwitcher } from "@core/ui/layout/common/theme-switcher";
import { BRAND } from "@core/config/branding";
import {
  buildSafePerPageBgCss,
  sanitizeBrandingCss,
  sanitizeCssAssetUrl,
} from "@core/common/sanitize";
import {
  useCoreLoginBrandingTokens as useLoginBrandingTokens,
  CoreSlotRenderer as SlotRenderer,
} from "@core/components/auth-surfaces";
import { CanvasRenderer } from "./builder/CanvasRenderer";
import { usePreviewDraft } from "./login-preview/usePreviewDraft";
import { PreviewForm } from "./login-preview/PreviewForm";
import { PreviewAccessibility } from "./login-preview/PreviewAccessibility";
import { renderPreviewLayout } from "./login-preview/render-preview-layout";

// Presentation only. Studio controls the draft, never a live login session.
export function LoginPreviewShell() {
  const [year] = useState(() => new Date().getFullYear());
  const [showPassword, setShowPassword] = useState(false);
  const { t, direction } = useI18n();
  const searchParams = useSearchParams();

  // Determine active page from URL query param or postMessage
  const urlPage = searchParams?.get("page") || "login";
  const draftOverrides = usePreviewDraft();
  // Inject CSS tokens from draft
  const { layout, config, slotConfig, a11y } = useLoginBrandingTokens({
    loginBrandingJson: draftOverrides?.loginBrandingJson ?? null,
    slotConfigJson: draftOverrides?.slotConfigJson ?? null,
    isSafeMode: false,
  });
  const rawParsed = parsePreviewBranding(draftOverrides?.loginBrandingJson);
  const logoUrl = sanitizeCssAssetUrl(rawParsed.logoUrl) || "/brand/app-logo-1024.png";
  const companyName = rawParsed.companyName || BRAND.name;
  const copyrightText = rawParsed.copyrightText || "";

  // Resolve page-specific overrides (M8) — per-page layout/headline/subtitle
  const activePageId = draftOverrides?.activeAuthPage || urlPage || "login";
  const pageOverride = rawParsed.pages?.[activePageId] ?? {};
  const headline = pageOverride.headline || rawParsed.headline || t("auth.branding.headline");
  const subtitle = pageOverride.subtitle || rawParsed.subtitle || t("auth.branding.subtitle");

  // Per-page layout override: each auth page can have its own layout
  // Falls back to the global layout from useLoginBrandingTokens
  const effectiveLayout = pageOverride.layout || layout;

  // Per-page background CSS override (M9) — built with strict CSS property allowlisting
  const perPageBgCss = buildSafePerPageBgCss(activePageId, pageOverride);
  const brandingForPanel = {
    logoUrl,
    companyName,
    name: companyName,
    loginHeadline: headline,
    loginSubtitle: subtitle,
    copyrightText,
    primaryColor: null,
    secondaryColor: null,
  } satisfies PreviewLayoutProps["brandingForPanel"];

  // Determine if branding panel should be transparent (unified bg mode)
  const isUnifiedBg = config?.tokens?.["split.bg.mode"] === "unified";
  const footerText = copyrightText || `© ${year} ${companyName}`;
  const formContent = (
    <div key={activePageId}>
      <PreviewForm
        currentPage={activePageId}
        showPassword={showPassword}
        onTogglePassword={() => setShowPassword((current) => !current)}
        slotConfig={slotConfig}
      />
    </div>
  );
  const topActions = (
    <div className="absolute end-8 start-8 top-8 z-20 flex items-center justify-end gap-5">
      <div className="flex gap-1">
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>
    </div>
  );

  const footer = (
    <div className="login-footer mt-8 text-center">
      <p className="text-[11px] font-medium text-[var(--login-text-muted,hsl(var(--muted-foreground))/50)]">
        {footerText}
      </p>
    </div>
  );

  const footerSlot = (
    <SlotRenderer slotId="login.footer" slotConfig={slotConfig} className="mt-6" />
  );

  // ”--€ Common styles ”--€
  // NOTE: We use a SINGLE layered `background` (CSS multiple backgrounds) so that:
  //   - `--login-bg-image` (image) renders ON TOP
  //   - `--login-bg` (solid or gradient) renders UNDERNEATH
  // Previously, separate `backgroundImage: none` was OVERRIDING the gradient.
  const bgStyle = "selection:bg-primary/20";
  // NOTE: CSS `background` shorthand RESETS all sub-properties (backgroundImage, backgroundSize, etc.)
  // So we MUST use a single `background` shorthand with CSS multiple backgrounds:
  //   Layer 1 (on top): image
  //   Layer 2 (behind): solid color or gradient
  // This matches LoginView.tsx's approach.
  const wrapperStyle: React.CSSProperties = {
    background: `var(--login-bg-image, none) var(--login-bg-image-position, center) / var(--login-bg-image-fit, cover) no-repeat, var(--login-bg, hsl(var(--background)))`,
    lineHeight: "var(--login-line-height, 1.5)",
    letterSpacing: "var(--login-letter-spacing, 0px)",
  };

  // For split layouts: depends on unified vs separated mode.
  const splitWrapperStyle: React.CSSProperties = isUnifiedBg
    ? { ...wrapperStyle }
    : {
        lineHeight: wrapperStyle.lineHeight,
        letterSpacing: wrapperStyle.letterSpacing,
        background: "hsl(var(--background))",
      };

  // Form-side style: in separated mode, applies the page bg controls to JUST the form section.
  const formSideStyle: React.CSSProperties = isUnifiedBg
    ? {}
    : {
        background: `var(--login-bg-image, none) var(--login-bg-image-position, center) / var(--login-bg-image-fit, cover) no-repeat, var(--login-bg, hsl(var(--background)))`,
      };
  // Reusable overlay div — sits on top of background, under content.
  // Uses CSS vars set by the token system; opacity=0 when overlay is disabled.
  const overlayDiv = (
    <div
      className="login-overlay"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1,
        pointerEvents: "none",
        backgroundColor: "var(--login-overlay-color, rgba(0,0,0,0.5))",
        opacity: "var(--login-overlay-opacity, 0)",
        backdropFilter: "blur(var(--login-overlay-blur, 0px))",
      }}
    />
  );
  const canvas = resolvePreviewCanvas(activePageId, pageOverride, rawParsed);
  return (
    <>
      <PreviewAccessibility a11y={a11y} />
      {perPageBgCss && <style>{sanitizeBrandingCss(perPageBgCss)}</style>}
      {canvas ? (
        <CanvasRenderer {...canvas} />
      ) : (
        renderPreviewLayout(effectiveLayout, {
          t,
          direction,
          bgStyle,
          logoUrl,
          companyName,
          headline,
          subtitle,
          footerText,
          isUnifiedBg,
          slotConfig,
          brandingForPanel,
          wrapperStyle,
          splitWrapperStyle,
          formSideStyle,
          overlayDiv,
          topActions,
          formContent,
          footer,
          footerSlot,
        })
      )}
    </>
  );
}
