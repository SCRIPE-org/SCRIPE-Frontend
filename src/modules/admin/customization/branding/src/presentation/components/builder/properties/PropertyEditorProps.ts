import type { CanvasComponent } from "../../../../domain/entities/CanvasComponent";
export interface PropertyEditorProps {
  type: CanvasComponent["type"];
  props: CanvasComponent["props"];
  onUpdateProps: (props: CanvasComponent["props"]) => void;
}
