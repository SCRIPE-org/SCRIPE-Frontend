import type { AuthPageOverride } from "../../../domain/entities/StudioDraft";
import type { CanvasComponent } from "../../../domain/entities/CanvasComponent";
type Page = Partial<AuthPageOverride>;
interface PreviewBranding extends Pick<
  Page,
  "canvasMode" | "canvasGridRows" | "canvasBackground" | "canvasPositionMode"
> {
  companyName?: string;
  logoUrl?: string;
  copyrightText?: string;
  headline?: string;
  subtitle?: string;
  components?: CanvasComponent[];
  pages?: Record<string, Page>;
}
export function parsePreviewBranding(json?: string): PreviewBranding {
  if (!json) return {};
  try {
    const draft: unknown = JSON.parse(json);
    return draft && typeof draft === "object" && !Array.isArray(draft)
      ? (draft as PreviewBranding)
      : {};
  } catch {
    return {};
  }
}

export function resolvePreviewCanvas(pageId: string, page: Page, draft: PreviewBranding) {
  // Global canvas settings belong exclusively to login.
  const fallback = pageId === "login" ? draft : undefined;
  if ((page.canvasMode || fallback?.canvasMode) !== "builder") return null;
  const components = page.canvasComponents?.length ? page.canvasComponents : fallback?.components;
  if (!Array.isArray(components)) return null;
  return {
    components,
    gridRows: page.canvasGridRows || fallback?.canvasGridRows || 8,
    canvasBackground: page.canvasBackground || fallback?.canvasBackground,
    positionMode: page.canvasPositionMode || fallback?.canvasPositionMode || ("grid" as const),
  };
}
