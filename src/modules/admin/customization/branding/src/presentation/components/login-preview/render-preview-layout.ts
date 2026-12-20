import type { LoginLayout } from "@core/common/types/login-branding.types";
import type { PreviewLayoutProps } from "./layout-props";
import {
  renderSplitLeft,
  renderSplitRight,
  renderSplitDiagonal,
  renderAsymmetric,
  renderSidebarCompact,
} from "./split-layouts";
import { renderCentered, renderMinimal, renderFloating, renderBrandedFull } from "./cards-layouts";
import { renderOverlay, renderGlassMorphism, renderSpotlight } from "./glass-layouts";
import {
  renderMagazine,
  renderStacked,
  renderCarousel,
  renderImmersive,
} from "./editorial-layouts";
import { renderDualPanel, renderVerticalSplit, renderGradientWave } from "./panels-layouts";
import { renderCornerCard, renderFullscreenForm, renderMosaic } from "./compact-layouts";
import { renderVault } from "./vault-layouts";
const layouts = {
  "split-left": renderSplitLeft,
  "split-right": renderSplitRight,
  "split-diagonal": renderSplitDiagonal,
  asymmetric: renderAsymmetric,
  "sidebar-compact": renderSidebarCompact,
  centered: renderCentered,
  minimal: renderMinimal,
  floating: renderFloating,
  "branded-full": renderBrandedFull,
  overlay: renderOverlay,
  "glass-morphism": renderGlassMorphism,
  spotlight: renderSpotlight,
  magazine: renderMagazine,
  stacked: renderStacked,
  carousel: renderCarousel,
  immersive: renderImmersive,
  "dual-panel": renderDualPanel,
  "vertical-split": renderVerticalSplit,
  "gradient-wave": renderGradientWave,
  "corner-card": renderCornerCard,
  "fullscreen-form": renderFullscreenForm,
  mosaic: renderMosaic,
  vault: renderVault,
} satisfies Record<LoginLayout, (props: PreviewLayoutProps) => React.ReactNode>;
function isLayout(key: string): key is LoginLayout {
  return Object.hasOwn(layouts, key);
}
export function renderPreviewLayout(key: string, props: PreviewLayoutProps) {
  return layouts[isLayout(key) ? key : "split-right"](props);
}
