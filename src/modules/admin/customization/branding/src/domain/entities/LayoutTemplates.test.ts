import { describe, expect, it } from "vitest";
import { getAllLayoutTemplates, layoutToTemplate } from "./LayoutTemplates";

const layouts = [
  "vault",
  "split-right",
  "split-left",
  "centered",
  "branded-full",
  "minimal",
  "overlay",
  "magazine",
  "stacked",
  "sidebar-compact",
  "asymmetric",
  "floating",
  "immersive",
  "split-diagonal",
  "carousel",
  "glass-morphism",
  "gradient-wave",
  "spotlight",
  "dual-panel",
  "corner-card",
  "vertical-split",
  "fullscreen-form",
  "mosaic",
] as const;

describe("branding template picker", () => {
  it("preserves the picker order and labels", () => {
    expect(getAllLayoutTemplates()).toEqual(layouts.map((layout) => ({ layout, label: layout })));
  });
  it.each(layouts)("creates an independent editable canvas for %s", (layout) => {
    const first = layoutToTemplate(layout);
    const second = layoutToTemplate(layout);
    expect(first).toEqual(second);
    expect(first.background).not.toBe(second.background);
    expect(first.components.length).toBeGreaterThan(0);
    first.components.forEach((component, index) => {
      expect(component.id).toBe("tmpl_" + (index + 1));
      expect(component).not.toBe(second.components[index]);
      expect(component.props).not.toBe(second.components[index]!.props);
      expect(component.locked).toBe(false);
    });
  });
  it("keeps Vault on the split-right starting canvas", () => {
    expect(layoutToTemplate("vault").components).toEqual(
      layoutToTemplate("split-right").components,
    );
  });
});
