/**
 * Settings Type Definitions
 *
 * All union types and the Settings interface for the dashboard theming engine.
 * This file is pure types — no runtime code, no React dependencies.
 */

// ── Color Themes ──────────────────────────────────────────

export type ColorTheme =
  | "scripe"
  | "purple"
  | "blue"
  | "green"
  | "orange"
  | "red"
  | "teal"
  | "pink"
  | "indigo"
  | "cyan"
  | "amber"
  | "yellow"
  | "lime"
  | "emerald"
  | "sky"
  | "violet"
  | "fuchsia"
  | "rose"
  | "slate"
  | "zinc"
  | "stone"
  | "gold"
  | "coral";

export type SecondaryColorTheme = ColorTheme;

// ── Background Themes ─────────────────────────────────────

export type LightBackgroundTheme =
  | "scripe"
  | "default"
  | "warm"
  | "cool"
  | "neutral"
  | "soft"
  | "cream"
  | "mint"
  | "lavender"
  | "rose"
  | "sky"
  | "sand"
  | "pearl"
  | "ice"
  | "linen"
  | "cloud"
  | "snow";

export type DarkBackgroundTheme =
  | "scripe"
  | "default"
  | "darker"
  | "pitch"
  | "slate"
  | "warm-dark"
  | "forest"
  | "ocean"
  | "purple-dark"
  | "crimson"
  | "midnight"
  | "charcoal"
  | "obsidian"
  | "navy"
  | "graphite"
  | "onyx"
  | "volcanic";

export type ShadowIntensity = "none" | "subtle" | "moderate" | "strong";
// "custom" retired in Wave C: nothing consumed the custom colour vars. Stored
// "custom" values resolve to "preset" via the merge-engine migration.
export type BackgroundMode = "preset" | "gradient";

// ── Gradient Themes ───────────────────────────────────────

export type GradientDirection =
  | "to-t"
  | "to-tr"
  | "to-r"
  | "to-br"
  | "to-b"
  | "to-bl"
  | "to-l"
  | "to-tl";

export type LightGradientTheme =
  | "none"
  | "sunrise"
  | "ocean-breeze"
  | "lavender-mist"
  | "meadow"
  | "peach-glow"
  | "sky-wash"
  | "cotton-candy"
  | "lemonade"
  | "seafoam"
  | "blush"
  | "arctic"
  | "golden-hour";

export type DarkGradientTheme =
  | "none"
  | "midnight-blue"
  | "aurora"
  | "deep-space"
  | "ember"
  | "twilight"
  | "neon-noir"
  | "volcanic-ash"
  | "northern-lights"
  | "abyss"
  | "cyber-punk"
  | "dark-forest"
  | "nebula";

// ── Layout ────────────────────────────────────────────────

// The multi-layout system was retired in favour of a single shell (nexus)
// governed entirely by the settings provider tokens/attributes. Stored values
// naming any of the old layouts are normalised to "nexus" by the merge-engine
// migration, so this union stays a single member with no runtime breakage.
export type LayoutTemplate = "nexus";

// ── Component Styles ──────────────────────────────────────

export type CardStyle = "default" | "glass" | "solid" | "bordered" | "elevated";
export type AnimationLevel = "none" | "minimal" | "moderate" | "high";
export type AnimationSpeed = "slow" | "normal" | "fast";
export type Theme = "light" | "dark" | "system";
export type FontSize = "xs" | "small" | "medium" | "default" | "large" | "xl";
export type BorderRadius = "none" | "small" | "default" | "large" | "full";

export type SpacingSize = "compact" | "default" | "comfortable" | "spacious";

export type TableStyle =
  | "default"
  | "striped"
  | "bordered"
  | "minimal"
  | "compact"
  | "glass"
  | "neon"
  | "gradient"
  | "neumorphism"
  | "cyberpunk"
  | "luxury"
  | "matrix"
  | "diamond";

export type LogoType = "sparkles" | "shield" | "image" | "custom";
export type LogoAnimation = "none" | "spin" | "pulse" | "fancy";
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";

export type TooltipStyle =
  | "default"
  | "rounded"
  | "sharp"
  | "bubble"
  | "glass"
  | "neon"
  | "minimal"
  | "elegant";
export type ToastDesign = "minimal" | "modern" | "gradient" | "outlined" | "filled";

// Twenty-six invented skins collapsed to one token surface — the select now
// renders the same field language as Input, which is the whole point of a
// design system. This union is checked against PERSISTED values, so every
// retired name is normalised to "default" by the merge-engine migration
// (RETIRED_SELECT_STYLES) before it can reach a merge.
export type SelectStyle = "default";

export type ToastStyle =
  | "classic"
  | "neon"
  | "glassmorphism"
  | "neumorphism"
  | "aurora"
  | "cosmic"
  | "minimal"
  | "modern"
  | "gradient"
  | "outlined";

export type HoverEffectType =
  | "none"
  | "elevate"
  | "scale"
  | "glow"
  | "shimmer"
  | "rotate"
  | "slide";
export type HoverEffectIntensity = "none" | "small" | "medium" | "strong";

// ── Settings Interface ────────────────────────────────────
//
// Wave C cull: the header/sidebar style + position fields, the four custom
// colour fields, the toast icon/duration pair, and the compact-mode flag were
// removed — each had zero behavioural readers (no CSS selector, no live
// component). Stored copies of culled fields are dropped by the merge-engine
// migration (see its cull list), so stale persisted JSON still deserialises
// cleanly.

// SCRIPE-818 cull: the 15 unstyled / retired component skin fields
// (buttonStyle, navigationStyle, iconStyle, inputStyle, badgeStyle,
// avatarStyle, formStyle, loadingStyle, modalStyle, treeStyle,
// datePickerStyle, calendarStyle, switchStyle, checkboxStyle, radioStyle) were
// removed; migrateStoredSettings discards stale persisted copies via
// KNOWN_KEYS so existing user/tenant blobs keep loading cleanly.

export interface Settings {
  // Color and theme
  colorTheme: ColorTheme;
  // True once the user has actively picked colorTheme —
  // gates whether dom-applicator writes data-theme (and so flips --primary).
  // Until then the workspace's own --workspace-hue/--workspace-chroma (the
  // tenant/product brand colour) is the sole accent source, unopposed. See
  // dom-applicator.ts and appearance-group.tsx for the read/write sides.
  colorThemeCustomized: boolean;
  lightBackgroundTheme: LightBackgroundTheme;
  darkBackgroundTheme: DarkBackgroundTheme;
  shadowIntensity: ShadowIntensity;
  secondaryColorTheme: SecondaryColorTheme;
  gradientDirection: GradientDirection;
  lightGradientTheme: LightGradientTheme;
  darkGradientTheme: DarkGradientTheme;
  activePalette: string;
  backgroundMode: BackgroundMode;
  gradientStartColor: string;
  gradientEndColor: string;
  layoutTemplate: LayoutTemplate;
  cardStyle: CardStyle;
  animationLevel: AnimationLevel;
  fontSize: FontSize;
  showDetailPanel: boolean;
  borderRadius: BorderRadius;

  // Component styles
  spacingSize: SpacingSize;
  tableStyle: TableStyle;

  // Logo
  logoType: LogoType;
  logoAnimation: LogoAnimation;
  logoSize: LogoSize;
  logoText: string;

  // App controls
  showBreadcrumbs: boolean;
  showUserAvatar: boolean;
  showNotifications: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  stickyHeader: boolean;
  collapsibleSidebar: boolean;
  showFooter: boolean;
  autoSave: boolean;
  showLogo: boolean;

  // Additional component styles
  tooltipStyle: TooltipStyle;
  selectStyle: SelectStyle;

  // Toast
  toastStyle: ToastStyle;

  // Hover effects
  hoverEffectType: HoverEffectType;
  hoverEffectIntensity: HoverEffectIntensity;
}
