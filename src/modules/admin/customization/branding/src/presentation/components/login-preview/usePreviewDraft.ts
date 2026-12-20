import { useEffect, useRef, useState } from "react";
import {
  isTrustedSameOriginParentMessage,
  parseStudioDraftUpdateMessage,
  parseStudioThemeMessage,
  postToPreviewParent,
  postToSameOriginParent,
} from "@core/common/postmessage-security";
import { useTheme } from "@core/providers/theme-provider";
export function usePreviewDraft() {
  const { setTheme } = useTheme();
  // Keep latest setTheme callback for MessageChannel port messages without re-handshaking
  const setThemeRef = useRef(setTheme);
  useEffect(() => {
    setThemeRef.current = setTheme;
  }, [setTheme]);

  // Draft overrides from studio via postMessage / MessageChannel
  const [draftOverrides, setDraftOverrides] = useState<{
    loginBrandingJson?: string;
    slotConfigJson?: string;
    activeAuthPage?: string;
  } | null>(null);

  // Listen for postMessage from studio parent (with sandboxed MessageChannel port support)
  useEffect(() => {
    const applyParentPayload = (data: unknown) => {
      const validTheme = parseStudioThemeMessage(data);
      if (validTheme) {
        setThemeRef.current(validTheme);
        return;
      }
      const validDraft = parseStudioDraftUpdateMessage(data);
      if (validDraft) {
        setDraftOverrides(validDraft);
        return;
      }
      if (
        typeof data === "object" &&
        data !== null &&
        (data as { type?: unknown }).type === "SCRIPE_STUDIO_RESET"
      ) {
        setDraftOverrides(null);
      }
    };

    // Signal to studio that preview is ready (transferring MessageChannel port2 to parent)
    const channel = typeof MessageChannel !== "undefined" ? new MessageChannel() : null;
    if (channel) {
      channel.port1.onmessage = (event) => applyParentPayload(event.data);
      if (!postToPreviewParent({ type: "SCRIPE_PREVIEW_READY" }, [channel.port2])) {
        postToSameOriginParent({ type: "SCRIPE_PREVIEW_READY" });
      }
    } else {
      postToSameOriginParent({ type: "SCRIPE_PREVIEW_READY" });
    }

    const handler = (e: MessageEvent) => {
      if (!isTrustedSameOriginParentMessage(e)) return;
      applyParentPayload(e.data);
    };

    window.addEventListener("message", handler);
    return () => {
      window.removeEventListener("message", handler);
      channel?.port1.close();
    };
  }, []);
  return draftOverrides;
}
