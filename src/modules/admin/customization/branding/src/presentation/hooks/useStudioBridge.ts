/**
 * useStudioBridge — postMessage Bridge for Customizer Studio ↔ iframe Preview
 *
 * FIXED: No ready-gate — sends drafts immediately on iframe load.
 * Uses requestAnimationFrame throttling for smooth 60fps updates.
 * Caches last draft and re-sends on iframe reload.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isTrustedPreviewIframeMessage } from "@core/common/postmessage-security";

// ── Message Types ──────────────────────────────────────
/**
 * Exported constant defining parameters and fields for s t u d i o_ m s g configurations.
 */
export const STUDIO_MSG = {
  DRAFT_UPDATE: "SCRIPE_STUDIO_DRAFT_UPDATE",
  RESET: "SCRIPE_STUDIO_RESET",
  PREVIEW_READY: "SCRIPE_PREVIEW_READY",
} as const;

/**
 * Interface defining property specifications, keys types, and structural contract rules for studio draft payload.
 */
export interface StudioDraftPayload {
  loginBrandingJson?: string;
  slotConfigJson?: string;
  activeAuthPage?: string;
}

// ── Hook ───────────────────────────────────────────────
/**
 * React hook/ViewModel orchestrating state and data flows for studio bridge.
 * Handles active states updates, form fields validations, and browser navigation controllers.
 */
export function useStudioBridge() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewPortRef = useRef<MessagePort | null>(null);
  const [isPreviewReady, setIsPreviewReady] = useState(false);
  const lastDraftRef = useRef<StudioDraftPayload | null>(null);
  const rafRef = useRef<number | null>(null);

  const postToPreview = useCallback((message: unknown) => {
    if (previewPortRef.current) {
      previewPortRef.current.postMessage(message);
      return;
    }
    if (
      iframeRef.current?.contentWindow &&
      typeof window !== "undefined" &&
      window.location.origin !== "null"
    ) {
      iframeRef.current.contentWindow.postMessage(message, window.location.origin);
    }
  }, []);

  // Listen for PREVIEW_READY from iframe (supporting sandboxed MessageChannel port handshake)
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (!isTrustedPreviewIframeMessage(e, iframeRef.current)) return;
      if (e.data?.type === STUDIO_MSG.PREVIEW_READY) {
        const incomingPort = e.ports?.[0] ?? null;
        if (incomingPort) {
          previewPortRef.current?.close();
          previewPortRef.current = incomingPort;
          incomingPort.start?.();
        }
        setIsPreviewReady(true);
        // Re-send cached draft on iframe ready
        if (lastDraftRef.current) {
          postToPreview({ type: STUDIO_MSG.DRAFT_UPDATE, payload: lastDraftRef.current });
        }
      }
    };
    window.addEventListener("message", handler);
    return () => {
      window.removeEventListener("message", handler);
      previewPortRef.current?.close();
      previewPortRef.current = null;
    };
  }, [postToPreview]);

  // Send draft changes to iframe (throttled via rAF)
  const sendDraft = useCallback(
    (draft: StudioDraftPayload) => {
      lastDraftRef.current = draft;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        postToPreview({ type: STUDIO_MSG.DRAFT_UPDATE, payload: draft });
      });
    },
    [postToPreview],
  );

  // Reset preview to live settings
  const resetPreview = useCallback(() => {
    lastDraftRef.current = null;
    postToPreview({ type: STUDIO_MSG.RESET });
  }, [postToPreview]);

  // Handle iframe load — re-send last draft
  const handleIframeLoad = useCallback(() => {
    // Give iframe a moment to set up its listener / MessageChannel handshake
    setTimeout(() => {
      if (lastDraftRef.current) {
        postToPreview({ type: STUDIO_MSG.DRAFT_UPDATE, payload: lastDraftRef.current });
      }
    }, 300);
  }, [postToPreview]);

  // Cleanup rAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    iframeRef,
    isPreviewReady,
    sendDraft,
    resetPreview,
    handleIframeLoad,
  };
}
