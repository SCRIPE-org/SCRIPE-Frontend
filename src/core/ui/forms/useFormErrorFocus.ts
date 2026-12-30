import { useCallback, useRef, useEffect } from "react";
import { readEffectiveReducedMotion } from "@core/hooks/use-effective-reduced-motion";

const INITIAL_FOCUS_DELAY_MS = 50;
const LAZY_MOUNT_FOCUS_TIMEOUT_MS = 3000;

const FOCUSABLE_CONTROL_SELECTOR =
  "input:not([type='hidden']):not([tabindex='-1']):not([disabled]):not(.sr-only):not(.hidden), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [role='combobox']:not([tabindex='-1']), [role='button']:not([tabindex='-1']), [tabindex]:not([tabindex='-1'])";

function isFocusableControl(node: Element | null): node is HTMLElement {
  if (!(node instanceof HTMLElement)) return false;
  if (node.getAttribute("aria-hidden") === "true") return false;
  if (node.tabIndex < 0) return false;
  if (node.classList.contains("sr-only") || node.classList.contains("hidden")) {
    return false;
  }
  if ("disabled" in node && (node as HTMLInputElement).disabled) return false;
  return true;
}

function resolveErrorFocusTarget(
  form: HTMLFormElement,
  fieldName: string,
): { anchor: HTMLElement | null; focusTarget: HTMLElement | null } {
  const escaped =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(fieldName)
      : fieldName.replace(/["\\]/g, "\\$&");
  const container = form.querySelector<HTMLElement>(`[data-field-name="${escaped}"]`);
  const byId = form.querySelector<HTMLElement>(`[id="${escaped}"]`);
  const byName = form.querySelector<HTMLElement>(`[name="${escaped}"]`);

  const rawTarget = byId || byName || container;
  const anchor = container || rawTarget;

  let focusTarget: HTMLElement | null = null;
  if (
    isFocusableControl(byId) &&
    (byId instanceof HTMLInputElement ||
      byId instanceof HTMLTextAreaElement ||
      byId instanceof HTMLSelectElement ||
      byId instanceof HTMLButtonElement ||
      byId.getAttribute("role") === "combobox" ||
      byId.getAttribute("role") === "button")
  ) {
    focusTarget = byId;
  } else {
    const searchRoot = container ?? rawTarget;
    focusTarget =
      searchRoot?.querySelector<HTMLElement>(FOCUSABLE_CONTROL_SELECTOR) ??
      (isFocusableControl(rawTarget) ? rawTarget : null);
  }

  return { anchor, focusTarget };
}

export function useFormErrorFocus() {
  const formRef = useRef<HTMLFormElement>(null);
  const focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const observerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const observerRef = useRef<MutationObserver | null>(null);

  const cancelPendingFocus = useCallback(() => {
    clearTimeout(focusTimer.current);
    focusTimer.current = undefined;
    clearTimeout(observerTimer.current);
    observerTimer.current = undefined;
    observerRef.current?.disconnect();
    observerRef.current = null;
  }, []);

  useEffect(() => cancelPendingFocus, [cancelPendingFocus]);

  const focusFirstErrorField = useCallback(
    (fieldName: string) => {
      cancelPendingFocus();
      const initialActiveElement = typeof document !== "undefined" ? document.activeElement : null;

      focusTimer.current = setTimeout(() => {
        const form = formRef.current;
        if (!form) return;

        const { anchor, focusTarget } = resolveErrorFocusTarget(form, fieldName);
        anchor?.scrollIntoView?.({
          behavior: readEffectiveReducedMotion() ? "instant" : "smooth",
          block: "center",
        });

        if (focusTarget && typeof focusTarget.focus === "function") {
          focusTarget.focus({ preventScroll: true });
          return;
        }

        if (typeof MutationObserver === "undefined") return;

        // Lazy Suspense controls (e.g. PhoneInput, ImageUploader, RichTextEditor) may still be
        // showing an aria-hidden skeleton at 50ms; watch briefly until the control mounts.
        const observeRoot = anchor ?? form;
        const observer = new MutationObserver(() => {
          const currentForm = formRef.current;
          if (!currentForm) {
            cancelPendingFocus();
            return;
          }
          const active = typeof document !== "undefined" ? document.activeElement : null;
          if (
            active &&
            active !== document.body &&
            active !== initialActiveElement &&
            currentForm.contains(active)
          ) {
            cancelPendingFocus();
            return;
          }
          const next = resolveErrorFocusTarget(currentForm, fieldName);
          if (next.focusTarget && typeof next.focusTarget.focus === "function") {
            next.focusTarget.focus({ preventScroll: true });
            cancelPendingFocus();
          }
        });

        observerRef.current = observer;
        observer.observe(observeRoot, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["disabled", "aria-hidden", "tabindex", "class"],
        });
        observerTimer.current = setTimeout(cancelPendingFocus, LAZY_MOUNT_FOCUS_TIMEOUT_MS);
      }, INITIAL_FOCUS_DELAY_MS);
    },
    [cancelPendingFocus],
  );

  return { formRef, focusFirstErrorField };
}
