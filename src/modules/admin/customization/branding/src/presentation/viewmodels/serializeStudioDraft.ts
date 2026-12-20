import type { StudioDraftProps as StudioDraft } from "../../domain/entities/StudioDraft";
export function serializeStudioDraft(draft: StudioDraft): string {
  return JSON.stringify({
    _schemaVersion: 1,
    canvasMode: draft.canvasMode,
    canvasPositionMode: draft.canvasPositionMode,
    canvasGridRows: draft.canvasGridRows,
    canvasBackground: draft.canvasBackground,
    components: draft.canvasComponents,
    layout: draft.layout,
    headline: draft.headline,
    subtitle: draft.subtitle,
    companyName: draft.companyName,
    logoUrl: draft.logoUrl,
    faviconUrl: draft.faviconUrl,
    copyrightText: draft.copyrightText,
    bgType: draft.bgType,
    bgGradientDirection: draft.bgGradientDirection,
    bgGradientFrom: draft.bgGradientFrom,
    bgGradientTo: draft.bgGradientTo,
    bgOverlayEnabled: draft.bgOverlayEnabled,
    bgOverlayColor: draft.bgOverlayColor,
    bgBlur: draft.bgBlur,
    // Dark bg passthrough
    darkBgType: draft.darkBgType,
    darkBgGradientDirection: draft.darkBgGradientDirection,
    darkBgGradientFrom: draft.darkBgGradientFrom,
    darkBgGradientTo: draft.darkBgGradientTo,
    darkBgOverlayEnabled: draft.darkBgOverlayEnabled,
    darkBgOverlayColor: draft.darkBgOverlayColor,
    darkBgBlur: draft.darkBgBlur,
    // Split panel passthrough
    splitBgMode: draft.splitBgMode,
    panelBgType: draft.panelBgType,
    panelBgGradientDirection: draft.panelBgGradientDirection,
    panelBgGradientFrom: draft.panelBgGradientFrom,
    panelBgGradientTo: draft.panelBgGradientTo,
    panelBgOverlayEnabled: draft.panelBgOverlayEnabled,
    panelBgOverlayColor: draft.panelBgOverlayColor,
    panelBgBlur: draft.panelBgBlur,
    formWidth: draft.formWidth,
    cardPadding: draft.cardPadding,
    elementGap: draft.elementGap,
    inputHeight: draft.inputHeight,
    btnSize: draft.btnSize,
    customCss: draft.customCss,
    safeMode: draft.safeMode,
    themeMode: draft.themeMode,
    // Multi-page branding — per-page layout/headline/subtitle
    pages: Object.keys(draft.pageOverrides).length > 0 ? draft.pageOverrides : undefined,
    tokens: {
      "color.primary": draft.primaryColor,
      "color.secondary": draft.secondaryColor,
      "color.background": draft.bgColor,
      "color.surface": draft.surfaceColor,
      "color.text": draft.textColor,
      "color.textMuted": draft.mutedColor,
      "color.border": draft.borderColor,
      "color.error": draft.errorColor,
      "color.success": draft.successColor,
      // Dark tokens — always emitted (both palettes always available)
      "dark.color.primary": draft.darkPrimaryColor,
      "dark.color.secondary": draft.darkSecondaryColor,
      "dark.color.background": draft.darkBgColor,
      "dark.color.surface": draft.darkSurfaceColor,
      "dark.color.text": draft.darkTextColor,
      "dark.color.textMuted": draft.darkMutedColor,
      "dark.color.border": draft.darkBorderColor,
      "dark.color.error": draft.darkErrorColor,
      "dark.color.success": draft.darkSuccessColor,
      // Dark background tokens — fully independent (no inherit from light)
      "dark.bg.image": draft.darkBgImageUrl,
      "dark.bg.image.fit":
        (
          {
            cover: "cover",
            contain: "contain",
            fill: "100% 100%",
            none: "auto",
            "scale-down": "contain",
          } as Record<string, string>
        )[draft.darkBgImageFit] || "cover",
      "dark.bg.image.position": draft.darkBgImagePosition,
      "dark.bg.gradient":
        draft.darkBgType === "gradient"
          ? `linear-gradient(${draft.darkBgGradientDirection}, ${draft.darkBgGradientFrom}, ${draft.darkBgGradientTo})`
          : "",
      "dark.overlay.opacity": draft.darkBgOverlayEnabled ? `${draft.darkBgOverlayOpacity}` : "0",
      "dark.overlay.color": draft.darkBgOverlayColor || "rgba(0,0,0,0.5)",
      "dark.overlay.blur": draft.darkBgOverlayEnabled ? `${draft.darkBgBlur}px` : "0px",
      // Panel tokens — LIGHT (for split layouts with independent panel bg)
      ...(draft.splitBgMode === "independent"
        ? {
            "panel.color.background": draft.panelBgColor,
            "panel.bg.image": draft.panelBgImageUrl,
            "panel.bg.image.fit":
              (
                {
                  cover: "cover",
                  contain: "contain",
                  fill: "100% 100%",
                  none: "auto",
                  "scale-down": "contain",
                } as Record<string, string>
              )[draft.panelBgImageFit] || "cover",
            "panel.bg.image.position": draft.panelBgImagePosition,
            "panel.bg.gradient":
              draft.panelBgType === "gradient"
                ? `linear-gradient(${draft.panelBgGradientDirection}, ${draft.panelBgGradientFrom}, ${draft.panelBgGradientTo})`
                : "",
            "panel.overlay.opacity": draft.panelBgOverlayEnabled
              ? `${draft.panelBgOverlayOpacity}`
              : "0",
            "panel.overlay.color": draft.panelBgOverlayColor || "rgba(0,0,0,0.5)",
            "panel.overlay.blur": draft.panelBgOverlayEnabled ? `${draft.panelBgBlur}px` : "0px",
            // Panel tokens — DARK (fully independent, no inherit from light panel)
            "dark.panel.color.background": draft.darkPanelBgColor,
            "dark.panel.bg.image": draft.darkPanelBgImageUrl,
            "dark.panel.bg.image.fit":
              (
                {
                  cover: "cover",
                  contain: "contain",
                  fill: "100% 100%",
                  none: "auto",
                  "scale-down": "contain",
                } as Record<string, string>
              )[draft.darkPanelBgImageFit] || "cover",
            "dark.panel.bg.image.position": draft.darkPanelBgImagePosition,
            "dark.panel.bg.gradient":
              draft.darkPanelBgType === "gradient"
                ? `linear-gradient(${draft.darkPanelBgGradientDirection}, ${draft.darkPanelBgGradientFrom}, ${draft.darkPanelBgGradientTo})`
                : "",
            "dark.panel.overlay.opacity": draft.darkPanelBgOverlayEnabled
              ? `${draft.darkPanelBgOverlayOpacity}`
              : "0",
            "dark.panel.overlay.color": draft.darkPanelBgOverlayColor || "rgba(0,0,0,0.5)",
            "dark.panel.overlay.blur": draft.darkPanelBgOverlayEnabled
              ? `${draft.darkPanelBgBlur}px`
              : "0px",
          }
        : {}),
      "font.body": draft.fontFamily,
      "font.bodyAr": draft.fontFamilyAr,
      "font.heading": draft.headingFont || draft.fontFamily,
      "font.size.headline": `${draft.headingSize}px`,
      "font.size.subtitle": `${draft.bodySize}px`,
      "font.weight.heading": `${draft.headingWeight}`,
      "font.weight.body": `${draft.bodyWeight}`,
      "font.lineHeight": `${draft.lineHeight}`,
      "font.letterSpacing": `${draft.letterSpacing}px`,
      "radius.card": `${draft.borderRadius}px`,
      "radius.button": `${draft.btnRadius}px`,
      "shadow.card": `0 ${Math.min(draft.borderRadius, 25)}px ${draft.borderRadius * 2}px rgba(0,0,0,0.1)`,
      "overlay.opacity": draft.bgOverlayEnabled ? `${draft.bgOverlayOpacity}` : "0",
      "overlay.color": draft.bgOverlayColor || "rgba(0,0,0,0.5)",
      "overlay.blur": draft.bgOverlayEnabled ? `${draft.bgBlur}px` : "0px",
      "spacing.formWidth": `${draft.formWidth}px`,
      "spacing.cardPadding": `${draft.cardPadding}px`,
      "spacing.elementGap": `${draft.elementGap}px`,
      "spacing.inputHeight": `${draft.inputHeight}px`,
      "split.bg.mode": draft.splitBgMode,
      "bg.image": draft.bgImageUrl,
      "bg.image.fit":
        (
          {
            cover: "cover",
            contain: "contain",
            fill: "100% 100%",
            none: "auto",
            "scale-down": "contain",
          } as Record<string, string>
        )[draft.bgImageFit] || "cover",
      "bg.image.position": draft.bgImagePosition,
      "bg.gradient":
        draft.bgType === "gradient"
          ? `linear-gradient(${draft.bgGradientDirection}, ${draft.bgGradientFrom}, ${draft.bgGradientTo})`
          : "",
      // ── Accessibility tokens ──
      // Focus & Keyboard
      "a11y.focusRing.enabled": `${draft.a11yFocusRingEnabled}`,
      "a11y.focusRing.color": draft.a11yFocusRingColor || draft.primaryColor,
      "a11y.focusRing.width": `${draft.a11yFocusRingWidth}px`,
      "a11y.focusRing.style": draft.a11yFocusRingStyle,
      "a11y.skipLink.enabled": `${draft.a11ySkipLinkEnabled}`,
      "a11y.highlightFocus": `${draft.a11yHighlightFocus}`,
      // Screen Reader
      "a11y.ariaLandmarks": `${draft.a11yAriaLandmarks}`,
      "a11y.formLabels.visible": `${draft.a11yFormLabelsVisible}`,
      "a11y.errorAnnounce": `${draft.a11yErrorAnnounce}`,
      "a11y.pageTitle": draft.a11yPageTitle,
      // Contrast & Colors
      "a11y.highContrast": `${draft.a11yHighContrastMode}`,
      "a11y.contrastPreset": draft.a11yContrastPreset,
      "a11y.saturation": `${draft.a11ySaturation}`,
      "a11y.highlightLinks": `${draft.a11yHighlightLinks}`,
      // Typography & Readability
      "a11y.minFontSize": `${draft.a11yMinFontSize}`,
      "a11y.contentScaling": `${draft.a11yContentScaling}`,
      "a11y.lineHeight": `${draft.a11yLineHeight}`,
      "a11y.letterSpacing": `${draft.a11yLetterSpacing}`,
      "a11y.wordSpacing": `${draft.a11yWordSpacing}`,
      "a11y.dyslexicFont": `${draft.a11yDyslexicFont}`,
      "a11y.textAlign": draft.a11yTextAlign,
      // Cursor & Reading Aids
      "a11y.cursorSize": draft.a11yCursorSize,
      "a11y.readingGuide": `${draft.a11yReadingGuide}`,
      "a11y.readingMask": `${draft.a11yReadingMask}`,
      // Motion & Animation
      "a11y.reducedMotion": draft.a11yReducedMotion,
      "a11y.animationDuration": `${draft.a11yAnimationDuration}`,
      "a11y.autoplayDisabled": `${draft.a11yAutoplayDisabled}`,
      "a11y.pauseAnimations": `${draft.a11yPauseAnimations}`,
      // Content & Media
      "a11y.hideImages": `${draft.a11yHideImages}`,
      "a11y.tooltips": `${draft.a11yTooltips}`,
      // Touch & Target Size
      "a11y.largeTargets": `${draft.a11yLargeTargets}`,
      "a11y.forcedColors": `${draft.a11yForcedColorsSupport}`,
    },
  });
}
