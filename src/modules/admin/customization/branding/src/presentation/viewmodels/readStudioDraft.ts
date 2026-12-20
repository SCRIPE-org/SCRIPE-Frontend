import type { BrandingConfigProps } from "../../domain/entities/BrandingConfig";
import {
  type StudioDraftProps as StudioDraft,
  DEFAULT_DRAFT,
} from "../../domain/entities/StudioDraft";
import {
  DEFAULT_CANVAS_COMPONENTS,
  DEFAULT_CANVAS_GRID_ROWS,
  DEFAULT_CANVAS_BACKGROUND,
} from "../../domain/entities/CanvasComponent";
export function buildDraftFromBranding(
  brandingData: BrandingConfigProps,
  useDraft = true,
): StudioDraft {
  const live = brandingData.loginBrandingJson ? JSON.parse(brandingData.loginBrandingJson) : {};
  const draftJson =
    useDraft && brandingData.draftBrandingJson ? JSON.parse(brandingData.draftBrandingJson) : null;

  const source = draftJson || live;
  const tokens = source.tokens || {};
  const slotRaw = brandingData.slotConfigJson;

  // Dashboard settings come from the separate dashboardThemeJson field, NOT from loginBrandingJson
  // Gap #5: Prefer draft dashboard theme (if exists and useDraft) over published version
  const draftDashboardRaw = useDraft && brandingData.draftDashboardThemeJson;
  const liveDashboardRaw = brandingData.dashboardThemeJson;
  const dashboardThemeRaw = draftDashboardRaw || liveDashboardRaw;
  const dashboardTheme = dashboardThemeRaw ? JSON.parse(dashboardThemeRaw) : null;

  return {
    layout: source.layout || "split-right",
    headline: source.headline || "",
    subtitle: source.subtitle || "",
    companyName: source.companyName || brandingData.companyName || "",
    logoUrl: source.logoUrl || brandingData.logoUrl || "",
    faviconUrl: source.faviconUrl || brandingData.faviconUrl || "",
    copyrightText: source.copyrightText || "",
    // Colors
    primaryColor:
      tokens["color.primary"] || brandingData.primaryColor || DEFAULT_DRAFT.primaryColor,
    secondaryColor:
      tokens["color.secondary"] || brandingData.secondaryColor || DEFAULT_DRAFT.secondaryColor,
    bgColor: tokens["color.background"] || DEFAULT_DRAFT.bgColor,
    surfaceColor: tokens["color.surface"] || DEFAULT_DRAFT.surfaceColor,
    textColor: tokens["color.text"] || DEFAULT_DRAFT.textColor,
    mutedColor: tokens["color.textMuted"] || DEFAULT_DRAFT.mutedColor,
    borderColor: tokens["color.border"] || DEFAULT_DRAFT.borderColor,
    errorColor: tokens["color.error"] || DEFAULT_DRAFT.errorColor,
    successColor: tokens["color.success"] || DEFAULT_DRAFT.successColor,
    themeMode: source.themeMode || "unified",
    darkPrimaryColor: tokens["dark.color.primary"] || DEFAULT_DRAFT.darkPrimaryColor,
    darkSecondaryColor: tokens["dark.color.secondary"] || DEFAULT_DRAFT.darkSecondaryColor,
    darkBgColor: tokens["dark.color.background"] || DEFAULT_DRAFT.darkBgColor,
    darkSurfaceColor: tokens["dark.color.surface"] || DEFAULT_DRAFT.darkSurfaceColor,
    darkTextColor: tokens["dark.color.text"] || DEFAULT_DRAFT.darkTextColor,
    darkMutedColor: tokens["dark.color.textMuted"] || DEFAULT_DRAFT.darkMutedColor,
    darkBorderColor: tokens["dark.color.border"] || DEFAULT_DRAFT.darkBorderColor,
    darkErrorColor: tokens["dark.color.error"] || DEFAULT_DRAFT.darkErrorColor,
    darkSuccessColor: tokens["dark.color.success"] || DEFAULT_DRAFT.darkSuccessColor,
    // Typography
    fontFamily: tokens["font.body"] || DEFAULT_DRAFT.fontFamily,
    fontFamilyAr: tokens["font.bodyAr"] || DEFAULT_DRAFT.fontFamilyAr,
    headingFont: tokens["font.heading"] || "",
    headingSize: parseInt(tokens["font.size.headline"] || "") || DEFAULT_DRAFT.headingSize,
    bodySize: parseInt(tokens["font.size.subtitle"] || "") || DEFAULT_DRAFT.bodySize,
    headingWeight: parseInt(tokens["font.weight.heading"] || "") || DEFAULT_DRAFT.headingWeight,
    bodyWeight: parseInt(tokens["font.weight.body"] || "") || DEFAULT_DRAFT.bodyWeight,
    lineHeight: parseFloat(tokens["font.lineHeight"] || "") || DEFAULT_DRAFT.lineHeight,
    letterSpacing: parseFloat(tokens["font.letterSpacing"] || "") || DEFAULT_DRAFT.letterSpacing,
    // Background
    bgType: source.bgType || "solid",
    bgGradientDirection: source.bgGradientDirection || DEFAULT_DRAFT.bgGradientDirection,
    bgGradientFrom: source.bgGradientFrom || DEFAULT_DRAFT.bgGradientFrom,
    bgGradientTo: source.bgGradientTo || DEFAULT_DRAFT.bgGradientTo,
    bgImageUrl: tokens["bg.image"] || "",
    bgImageFit: source.bgImageFit || DEFAULT_DRAFT.bgImageFit,
    bgImagePosition: source.bgImagePosition || DEFAULT_DRAFT.bgImagePosition,
    bgOverlayEnabled: source.bgOverlayEnabled ?? false,
    bgOverlayColor: source.bgOverlayColor || DEFAULT_DRAFT.bgOverlayColor,
    bgOverlayOpacity: parseFloat(tokens["overlay.opacity"] || "") || DEFAULT_DRAFT.bgOverlayOpacity,
    bgBlur: parseInt(source.bgBlur || "") || DEFAULT_DRAFT.bgBlur,
    // Dark background
    darkBgType: source.darkBgType || DEFAULT_DRAFT.darkBgType,
    darkBgGradientDirection:
      source.darkBgGradientDirection || DEFAULT_DRAFT.darkBgGradientDirection,
    darkBgGradientFrom: source.darkBgGradientFrom || DEFAULT_DRAFT.darkBgGradientFrom,
    darkBgGradientTo: source.darkBgGradientTo || DEFAULT_DRAFT.darkBgGradientTo,
    darkBgImageUrl: tokens["dark.bg.image"] || source.darkBgImageUrl || "",
    darkBgImageFit: source.darkBgImageFit || DEFAULT_DRAFT.darkBgImageFit,
    darkBgImagePosition: source.darkBgImagePosition || DEFAULT_DRAFT.darkBgImagePosition,
    darkBgOverlayEnabled: source.darkBgOverlayEnabled ?? false,
    darkBgOverlayColor: source.darkBgOverlayColor || DEFAULT_DRAFT.darkBgOverlayColor,
    darkBgOverlayOpacity:
      parseFloat(tokens["dark.overlay.opacity"] || "") || DEFAULT_DRAFT.darkBgOverlayOpacity,
    darkBgBlur: parseInt(source.darkBgBlur || "") || DEFAULT_DRAFT.darkBgBlur,
    // Split panel bg — LIGHT
    splitBgMode: source.splitBgMode || DEFAULT_DRAFT.splitBgMode,
    panelBgType: source.panelBgType || DEFAULT_DRAFT.panelBgType,
    panelBgColor:
      tokens["panel.color.background"] || source.panelBgColor || DEFAULT_DRAFT.panelBgColor,
    panelBgGradientDirection:
      source.panelBgGradientDirection || DEFAULT_DRAFT.panelBgGradientDirection,
    panelBgGradientFrom: source.panelBgGradientFrom || DEFAULT_DRAFT.panelBgGradientFrom,
    panelBgGradientTo: source.panelBgGradientTo || DEFAULT_DRAFT.panelBgGradientTo,
    panelBgImageUrl: tokens["panel.bg.image"] || source.panelBgImageUrl || "",
    panelBgImageFit: source.panelBgImageFit || DEFAULT_DRAFT.panelBgImageFit,
    panelBgImagePosition: source.panelBgImagePosition || DEFAULT_DRAFT.panelBgImagePosition,
    panelBgOverlayEnabled: source.panelBgOverlayEnabled ?? false,
    panelBgOverlayColor: source.panelBgOverlayColor || DEFAULT_DRAFT.panelBgOverlayColor,
    panelBgOverlayOpacity:
      parseFloat(source.panelBgOverlayOpacity || "") || DEFAULT_DRAFT.panelBgOverlayOpacity,
    panelBgBlur: parseInt(source.panelBgBlur || "") || DEFAULT_DRAFT.panelBgBlur,
    // Split panel bg — DARK
    darkPanelBgType: source.darkPanelBgType || DEFAULT_DRAFT.darkPanelBgType,
    darkPanelBgColor:
      tokens["dark.panel.color.background"] ||
      source.darkPanelBgColor ||
      DEFAULT_DRAFT.darkPanelBgColor,
    darkPanelBgGradientDirection:
      source.darkPanelBgGradientDirection || DEFAULT_DRAFT.darkPanelBgGradientDirection,
    darkPanelBgGradientFrom:
      source.darkPanelBgGradientFrom || DEFAULT_DRAFT.darkPanelBgGradientFrom,
    darkPanelBgGradientTo: source.darkPanelBgGradientTo || DEFAULT_DRAFT.darkPanelBgGradientTo,
    darkPanelBgImageUrl: tokens["dark.panel.bg.image"] || source.darkPanelBgImageUrl || "",
    darkPanelBgImageFit: source.darkPanelBgImageFit || DEFAULT_DRAFT.darkPanelBgImageFit,
    darkPanelBgImagePosition:
      source.darkPanelBgImagePosition || DEFAULT_DRAFT.darkPanelBgImagePosition,
    darkPanelBgOverlayEnabled: source.darkPanelBgOverlayEnabled ?? false,
    darkPanelBgOverlayColor:
      source.darkPanelBgOverlayColor || DEFAULT_DRAFT.darkPanelBgOverlayColor,
    darkPanelBgOverlayOpacity:
      parseFloat(source.darkPanelBgOverlayOpacity || "") || DEFAULT_DRAFT.darkPanelBgOverlayOpacity,
    darkPanelBgBlur: parseInt(source.darkPanelBgBlur || "") || DEFAULT_DRAFT.darkPanelBgBlur,
    // Spacing
    borderRadius: parseInt(tokens["radius.card"] || "") || DEFAULT_DRAFT.borderRadius,
    formWidth: parseInt(source.formWidth || "") || DEFAULT_DRAFT.formWidth,
    cardPadding: parseInt(source.cardPadding || "") || DEFAULT_DRAFT.cardPadding,
    elementGap: parseInt(source.elementGap || "") || DEFAULT_DRAFT.elementGap,
    inputHeight: parseInt(source.inputHeight || "") || DEFAULT_DRAFT.inputHeight,
    btnRadius: parseInt(tokens["radius.button"] || "") || DEFAULT_DRAFT.btnRadius,
    btnSize: source.btnSize || DEFAULT_DRAFT.btnSize,
    // Slots
    slotConfig: slotRaw ? JSON.parse(slotRaw) : { _schemaVersion: 1, slots: {} },
    // Advanced
    customCss: source.customCss || "",
    safeMode: brandingData.isSafeMode ?? false,
    // Multi-Page Branding
    pageOverrides: source.pages || {},
    // Page Builder (M10)
    canvasMode: source.canvasMode || DEFAULT_DRAFT.canvasMode,
    canvasComponents: source.components || DEFAULT_CANVAS_COMPONENTS,
    canvasGridRows: source.canvasGridRows || DEFAULT_CANVAS_GRID_ROWS,
    canvasBackground: source.canvasBackground || DEFAULT_CANVAS_BACKGROUND,
    canvasPositionMode: source.canvasPositionMode || DEFAULT_DRAFT.canvasPositionMode,
    // Accessibility
    // Focus & Keyboard
    a11yFocusRingEnabled:
      source.a11yFocusRingEnabled ?? tokens["a11y.focusRing.enabled"] !== "false",
    a11yFocusRingColor:
      source.a11yFocusRingColor ||
      tokens["a11y.focusRing.color"] ||
      DEFAULT_DRAFT.a11yFocusRingColor,
    a11yFocusRingWidth:
      parseInt(tokens["a11y.focusRing.width"] || "") ||
      source.a11yFocusRingWidth ||
      DEFAULT_DRAFT.a11yFocusRingWidth,
    a11yFocusRingStyle: source.a11yFocusRingStyle || DEFAULT_DRAFT.a11yFocusRingStyle,
    a11ySkipLinkEnabled: source.a11ySkipLinkEnabled ?? tokens["a11y.skipLink.enabled"] !== "false",
    a11yHighlightFocus: source.a11yHighlightFocus ?? tokens["a11y.highlightFocus"] === "true",
    // Screen Reader
    a11yAriaLandmarks: source.a11yAriaLandmarks ?? tokens["a11y.ariaLandmarks"] !== "false",
    a11yFormLabelsVisible:
      source.a11yFormLabelsVisible ?? tokens["a11y.formLabels.visible"] !== "false",
    a11yErrorAnnounce: source.a11yErrorAnnounce ?? tokens["a11y.errorAnnounce"] !== "false",
    a11yPageTitle: source.a11yPageTitle || tokens["a11y.pageTitle"] || "",
    // Contrast & Colors
    a11yHighContrastMode: source.a11yHighContrastMode ?? tokens["a11y.highContrast"] === "true",
    a11yContrastPreset:
      source.a11yContrastPreset ||
      tokens["a11y.contrastPreset"] ||
      DEFAULT_DRAFT.a11yContrastPreset,
    a11ySaturation:
      parseInt(tokens["a11y.saturation"] || "") ||
      (source.a11ySaturation ?? DEFAULT_DRAFT.a11ySaturation),
    a11yHighlightLinks: source.a11yHighlightLinks ?? tokens["a11y.highlightLinks"] === "true",
    // Typography & Readability
    a11yMinFontSize:
      parseInt(tokens["a11y.minFontSize"] || "") ||
      source.a11yMinFontSize ||
      DEFAULT_DRAFT.a11yMinFontSize,
    a11yContentScaling:
      parseInt(tokens["a11y.contentScaling"] || "") ||
      (source.a11yContentScaling ?? DEFAULT_DRAFT.a11yContentScaling),
    a11yLineHeight:
      parseFloat(tokens["a11y.lineHeight"] || "") ||
      (source.a11yLineHeight ?? DEFAULT_DRAFT.a11yLineHeight),
    a11yLetterSpacing:
      parseFloat(tokens["a11y.letterSpacing"] || "") ||
      (source.a11yLetterSpacing ?? DEFAULT_DRAFT.a11yLetterSpacing),
    a11yWordSpacing:
      parseFloat(tokens["a11y.wordSpacing"] || "") ||
      (source.a11yWordSpacing ?? DEFAULT_DRAFT.a11yWordSpacing),
    a11yDyslexicFont: source.a11yDyslexicFont ?? tokens["a11y.dyslexicFont"] === "true",
    a11yTextAlign: source.a11yTextAlign || tokens["a11y.textAlign"] || DEFAULT_DRAFT.a11yTextAlign,
    // Cursor & Reading Aids
    a11yCursorSize:
      source.a11yCursorSize || tokens["a11y.cursorSize"] || DEFAULT_DRAFT.a11yCursorSize,
    a11yReadingGuide: source.a11yReadingGuide ?? tokens["a11y.readingGuide"] === "true",
    a11yReadingMask: source.a11yReadingMask ?? tokens["a11y.readingMask"] === "true",
    // Motion & Animation
    a11yReducedMotion: source.a11yReducedMotion || DEFAULT_DRAFT.a11yReducedMotion,
    a11yAnimationDuration:
      parseInt(tokens["a11y.animationDuration"] || "") ||
      source.a11yAnimationDuration ||
      DEFAULT_DRAFT.a11yAnimationDuration,
    a11yAutoplayDisabled: source.a11yAutoplayDisabled ?? tokens["a11y.autoplayDisabled"] === "true",
    a11yPauseAnimations: source.a11yPauseAnimations ?? tokens["a11y.pauseAnimations"] === "true",
    // Content & Media
    a11yHideImages: source.a11yHideImages ?? tokens["a11y.hideImages"] === "true",
    a11yTooltips: source.a11yTooltips ?? tokens["a11y.tooltips"] === "true",
    // Touch & Target Size
    a11yLargeTargets: source.a11yLargeTargets ?? tokens["a11y.largeTargets"] === "true",
    a11yForcedColorsSupport:
      source.a11yForcedColorsSupport ?? tokens["a11y.forcedColors"] !== "false",
    // Dashboard — loaded from separate dashboardThemeJson field (not inside login branding)
    dashboardSettings:
      dashboardTheme || source.dashboardSettings || DEFAULT_DRAFT.dashboardSettings,
  };
}
