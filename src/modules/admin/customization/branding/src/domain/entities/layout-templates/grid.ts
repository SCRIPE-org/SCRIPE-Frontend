import type { CanvasComponent } from "../CanvasComponent";

export type GridComponentDef = Omit<
  CanvasComponent,
  "id" | "x" | "y" | "width" | "height" | "locked"
>;
