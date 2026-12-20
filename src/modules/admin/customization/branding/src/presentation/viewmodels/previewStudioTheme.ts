import {
  type StudioDraftProps as StudioDraft,
  DEFAULT_DRAFT,
} from "../../domain/entities/StudioDraft";
import type { AuthPageOverride } from "../../domain/entities/StudioDraft";
export function previewStudioTheme(draft: StudioDraft, themeDataJson: string): StudioDraft {
  const parsed = JSON.parse(themeDataJson);

  // Support BOTH formats:
  //   1. Seeder format:  { colors: { primary, background, ... }, typography: { fontFamily }, spacing: { borderRadius } }
  //   2. Tokens format:  { tokens: { "color.primary", "font.body", "radius.card" } }
  const tokens = parsed.tokens || {};
  const colors = parsed.colors || {};
  const typography = parsed.typography || {};
  const spacing = parsed.spacing || {};

  // Helper to parse int from token string like "12px" -> 12
  const tInt = (key: string, fb?: number) => parseInt(tokens[key] || "") || fb || 0;
  const tFloat = (key: string, fb?: number) => parseFloat(tokens[key] || "") || fb || 0;

  return {
    ...DEFAULT_DRAFT,
    layout: parsed.layout || DEFAULT_DRAFT.layout,
    headline: parsed.headline || "",
    subtitle: parsed.subtitle || "",
    companyName: parsed.companyName || draft.companyName,
    logoUrl: parsed.logoUrl || draft.logoUrl,
    faviconUrl: parsed.faviconUrl || draft.faviconUrl,
    copyrightText: parsed.copyrightText || draft.copyrightText,

    // ── Theme Mode ──
    themeMode: parsed.themeMode || DEFAULT_DRAFT.themeMode,

    // ── Light Palette — tokens first, then seeder colors, then defaults ──
    primaryColor: tokens["color.primary"] || colors.primary || DEFAULT_DRAFT.primaryColor,
    secondaryColor: tokens["color.secondary"] || colors.secondary || DEFAULT_DRAFT.secondaryColor,
    bgColor: tokens["color.background"] || colors.background || DEFAULT_DRAFT.bgColor,
    surfaceColor: tokens["color.surface"] || colors.surface || DEFAULT_DRAFT.surfaceColor,
    textColor: tokens["color.text"] || colors.text || DEFAULT_DRAFT.textColor,
    mutedColor: tokens["color.textMuted"] || colors.muted || DEFAULT_DRAFT.mutedColor,
    borderColor: tokens["color.border"] || colors.border || DEFAULT_DRAFT.borderColor,
    errorColor: tokens["color.error"] || colors.error || DEFAULT_DRAFT.errorColor,
    successColor: tokens["color.success"] || colors.success || DEFAULT_DRAFT.successColor,

    // ── Dark Palette ──
    darkPrimaryColor: tokens["dark.color.primary"] || DEFAULT_DRAFT.darkPrimaryColor,
    darkSecondaryColor: tokens["dark.color.secondary"] || DEFAULT_DRAFT.darkSecondaryColor,
    darkBgColor: tokens["dark.color.background"] || DEFAULT_DRAFT.darkBgColor,
    darkSurfaceColor: tokens["dark.color.surface"] || DEFAULT_DRAFT.darkSurfaceColor,
    darkTextColor: tokens["dark.color.text"] || DEFAULT_DRAFT.darkTextColor,
    darkMutedColor: tokens["dark.color.textMuted"] || DEFAULT_DRAFT.darkMutedColor,
    darkBorderColor: tokens["dark.color.border"] || DEFAULT_DRAFT.darkBorderColor,
    darkErrorColor: tokens["dark.color.error"] || DEFAULT_DRAFT.darkErrorColor,
    darkSuccessColor: tokens["dark.color.success"] || DEFAULT_DRAFT.darkSuccessColor,

    // ── Typography — tokens first, then seeder typography object ──
    fontFamily: tokens["font.body"] || typography.fontFamily || DEFAULT_DRAFT.fontFamily,
    fontFamilyAr: tokens["font.bodyAr"] || DEFAULT_DRAFT.fontFamilyAr,
    headingFont: tokens["font.heading"] || typography.headingFont || "",
    headingSize: tInt("font.size.headline", typography.headingSize || DEFAULT_DRAFT.headingSize),
    bodySize: tInt("font.size.subtitle", typography.bodySize || DEFAULT_DRAFT.bodySize),
    headingWeight: tInt("font.weight.heading", DEFAULT_DRAFT.headingWeight),
    bodyWeight: tInt("font.weight.body", DEFAULT_DRAFT.bodyWeight),
    lineHeight: tFloat("font.lineHeight", DEFAULT_DRAFT.lineHeight),
    letterSpacing: tFloat("font.letterSpacing", DEFAULT_DRAFT.letterSpacing),

    // ── Spacing — tokens first, then seeder spacing object ──
    borderRadius: tInt("radius.card", spacing.borderRadius || DEFAULT_DRAFT.borderRadius),
    btnRadius: tInt("radius.button", spacing.btnRadius || DEFAULT_DRAFT.btnRadius),
    formWidth: tInt("spacing.formWidth", spacing.formWidth || DEFAULT_DRAFT.formWidth),
    cardPadding: tInt("spacing.cardPadding", spacing.cardPadding || DEFAULT_DRAFT.cardPadding),
    elementGap: tInt("spacing.elementGap", DEFAULT_DRAFT.elementGap),
    inputHeight: tInt("spacing.inputHeight", DEFAULT_DRAFT.inputHeight),
    btnSize: parsed.btnSize || DEFAULT_DRAFT.btnSize,

    // ── Background ──
    bgType: parsed.bgType || DEFAULT_DRAFT.bgType,
    bgGradientDirection: parsed.bgGradientDirection || DEFAULT_DRAFT.bgGradientDirection,
    bgGradientFrom: parsed.bgGradientFrom || DEFAULT_DRAFT.bgGradientFrom,
    bgGradientTo: parsed.bgGradientTo || DEFAULT_DRAFT.bgGradientTo,
    bgImageUrl: tokens["bg.image"] || "",
    bgOverlayEnabled: parsed.bgOverlayEnabled ?? DEFAULT_DRAFT.bgOverlayEnabled,
    bgOverlayColor: parsed.bgOverlayColor || DEFAULT_DRAFT.bgOverlayColor,
    bgOverlayOpacity: tFloat("overlay.opacity", DEFAULT_DRAFT.bgOverlayOpacity),
    bgBlur: typeof parsed.bgBlur === "number" ? parsed.bgBlur : DEFAULT_DRAFT.bgBlur,

    // ── Dark Background ──
    darkBgType: parsed.darkBgType || DEFAULT_DRAFT.darkBgType,
    darkBgGradientDirection:
      parsed.darkBgGradientDirection || DEFAULT_DRAFT.darkBgGradientDirection,
    darkBgGradientFrom: parsed.darkBgGradientFrom || DEFAULT_DRAFT.darkBgGradientFrom,
    darkBgGradientTo: parsed.darkBgGradientTo || DEFAULT_DRAFT.darkBgGradientTo,
    darkBgImageUrl: tokens["dark.bg.image"] || "",
    darkBgOverlayEnabled: parsed.darkBgOverlayEnabled ?? DEFAULT_DRAFT.darkBgOverlayEnabled,
    darkBgOverlayColor: parsed.darkBgOverlayColor || DEFAULT_DRAFT.darkBgOverlayColor,
    darkBgOverlayOpacity: tFloat("dark.overlay.opacity", DEFAULT_DRAFT.darkBgOverlayOpacity),
    darkBgBlur:
      typeof parsed.darkBgBlur === "number" ? parsed.darkBgBlur : DEFAULT_DRAFT.darkBgBlur,

    // ── Custom CSS ──
    customCss: parsed.customCss || "",

    // ── Keep current slots, safe mode & builder state ──
    slotConfig: draft.slotConfig,
    safeMode: draft.safeMode,
    canvasMode: draft.canvasMode,
    canvasComponents: draft.canvasComponents,
    canvasGridRows: draft.canvasGridRows,
    canvasBackground: draft.canvasBackground,
    dashboardSettings: draft.dashboardSettings,

    // ── Import per-page overrides from theme (if present) ──
    pageOverrides: (() => {
      const themePages = parsed.pages as Record<string, Partial<AuthPageOverride>> | undefined;
      if (!themePages) return draft.pageOverrides;
      const merged = { ...draft.pageOverrides };
      for (const [pageId, pageData] of Object.entries(themePages)) {
        const typedPageId = pageId as keyof typeof merged;
        merged[typedPageId] = {
          ...(merged[typedPageId] || { inheritBackground: true }),
          layout: pageData.layout || merged[typedPageId]?.layout || "centered",
          headline: pageData.headline || merged[typedPageId]?.headline || "",
          subtitle: pageData.subtitle || merged[typedPageId]?.subtitle || "",
        };
      }
      return merged;
    })(),
  };
}
