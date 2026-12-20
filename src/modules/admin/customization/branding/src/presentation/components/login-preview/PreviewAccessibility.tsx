import { useRef, useEffect, useCallback } from "react";
import { Accessibility } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import type { useCoreLoginBrandingTokens } from "@core/components/auth-surfaces";
type Options = ReturnType<typeof useCoreLoginBrandingTokens>["a11y"];
export function PreviewAccessibility({ a11y }: { a11y: Options }) {
  const { t, direction } = useI18n();
  const readingGuideRef = useRef<HTMLDivElement | null>(null);
  const readingMaskTopRef = useRef<HTMLDivElement | null>(null);
  const readingMaskBottomRef = useRef<HTMLDivElement | null>(null);

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (readingGuideRef.current) {
      readingGuideRef.current.style.top = `${e.clientY - 6}px`;
    }
    if (readingMaskTopRef.current && readingMaskBottomRef.current) {
      readingMaskTopRef.current.style.height = `${Math.max(0, e.clientY - 40)}px`;
      readingMaskBottomRef.current.style.top = `${e.clientY + 40}px`;
      readingMaskBottomRef.current.style.height = `${Math.max(0, window.innerHeight - e.clientY - 40)}px`;
    }
  }, []);

  const readingGuide = a11y.readingGuide;
  const readingMask = a11y.readingMask;
  useEffect(() => {
    if (readingGuide || readingMask) {
      document.addEventListener("mousemove", onMouseMove);
      return () => document.removeEventListener("mousemove", onMouseMove);
    }
  }, [readingGuide, readingMask, onMouseMove]);

  // Count active accessibility features for badge
  const activeA11yCount = [
    a11y.focusRingEnabled,
    a11y.skipLinkEnabled,
    a11y.highlightFocus,
    a11y.ariaLandmarks,
    a11y.formLabelsVisible,
    a11y.errorAnnounce,
    a11y.highContrastMode,
    a11y.contrastPreset !== "normal",
    a11y.saturation !== 100,
    a11y.highlightLinks,
    a11y.minFontSize > 14,
    a11y.contentScaling !== 100,
    a11y.lineHeight > 0,
    a11y.letterSpacing > 0,
    a11y.wordSpacing > 0,
    a11y.dyslexicFont,
    a11y.textAlign !== "inherit",
    a11y.cursorSize !== "default",
    a11y.readingGuide,
    a11y.readingMask,
    a11y.reducedMotion === "always",
    a11y.pauseAnimations,
    a11y.autoplayDisabled,
    a11y.hideImages,
    a11y.tooltips,
    a11y.largeTargets,
  ].filter(Boolean).length;
  const a11yActiveBadge =
    activeA11yCount > 0 ? (
      <div className="pointer-events-none fixed bottom-4 end-4 z-toast" dir={direction}>
        <Badge variant="info" className="gap-1.5 px-3 py-1">
          <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />
          {t("studio.builder.preview.a11yActiveCount", { count: activeA11yCount })}
        </Badge>
      </div>
    ) : null;

  // ── A11y: Reading guide + mask containers (position:fixed, rendered once) ──
  const a11yFixedElements = (
    <>
      {a11y.readingGuide && (
        <div
          ref={readingGuideRef}
          className="login-a11y-reading-guide"
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            top: -20,
            height: 12,
            pointerEvents: "none",
            zIndex: 99999,
          }}
        />
      )}
      {a11y.readingMask && (
        <>
          <div
            ref={readingMaskTopRef}
            className="login-a11y-reading-mask-top"
            style={{
              position: "fixed",
              left: 0,
              right: 0,
              top: 0,
              height: 0,
              pointerEvents: "none",
              zIndex: 99998,
            }}
          />
          <div
            ref={readingMaskBottomRef}
            className="login-a11y-reading-mask-bottom"
            style={{
              position: "fixed",
              left: 0,
              right: 0,
              bottom: 0,
              height: "100vh",
              pointerEvents: "none",
              zIndex: 99998,
            }}
          />
        </>
      )}
    </>
  );
  return (
    <>
      {a11yFixedElements}
      {a11yActiveBadge}
    </>
  );
}
