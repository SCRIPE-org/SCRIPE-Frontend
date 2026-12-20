import type { CanvasComponent, CanvasBackground } from "./CanvasComponent";
import type { LoginLayout } from "@core/domain/entities/LoginBrandingTypes";

import { splitRight, splitLeft, splitDiagonal, verticalSplit } from "./layout-templates/split";
import { centered, minimal, sidebarCompact, cornerCard } from "./layout-templates/compact";
import { dualPanel, asymmetric, stacked } from "./layout-templates/panels";
import { magazine, mosaic, carousel } from "./layout-templates/editorial";
import { brandedFull, immersive, fullscreenForm, spotlight } from "./layout-templates/backgrounds";
import { floating, overlay, glassMorphism, gradientWave } from "./layout-templates/layers";
import type { GridComponentDef } from "./layout-templates/grid";

export interface LayoutTemplate {
  layout: LoginLayout;
  label: string;
  components: CanvasComponent[];
  gridRows: number;
  background: CanvasBackground;
}

const TEMPLATE_GENERATORS: Record<LoginLayout, () => GridComponentDef[]> = {
  // Vault is a split-style cinematic layout; reuse the split-right canvas template
  // as its builder starting point.
  vault: splitRight,
  "split-right": splitRight,
  "split-left": splitLeft,
  centered,
  "branded-full": brandedFull,
  minimal,
  overlay,
  magazine,
  stacked,
  "sidebar-compact": sidebarCompact,
  asymmetric,
  floating,
  immersive,
  "split-diagonal": splitDiagonal,
  carousel,
  "glass-morphism": glassMorphism,
  "gradient-wave": gradientWave,
  spotlight,
  "dual-panel": dualPanel,
  "corner-card": cornerCard,
  "vertical-split": verticalSplit,
  "fullscreen-form": fullscreenForm,
  mosaic,
};

/**
 * Convert a named layout preset to a builder canvas configuration.
 * Returns fresh component instances with unique IDs on each call.
 */
export function layoutToTemplate(layout: LoginLayout): LayoutTemplate {
  const generator = TEMPLATE_GENERATORS[layout] || centered;
  const rawComponents = generator();

  const components: CanvasComponent[] = rawComponents.map((comp, index) => ({
    id: `tmpl_${index + 1}`,
    ...comp,
    x: 0,
    y: 0,
    width: 200,
    height: 100,
    locked: false,
  }));

  return {
    layout,
    label: layout,
    components,
    gridRows: 8,
    background: { type: "inherit", value: "" },
  };
}

/**
 * Get all available layout templates for the "Start from Template" picker.
 */
export function getAllLayoutTemplates(): { layout: LoginLayout; label: string }[] {
  return Object.keys(TEMPLATE_GENERATORS).map((layout) => ({
    layout: layout as LoginLayout,
    label: layout,
  }));
}
