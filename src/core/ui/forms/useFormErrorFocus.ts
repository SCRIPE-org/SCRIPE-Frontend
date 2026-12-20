import { useCallback, useRef, useEffect } from "react";

export function useFormErrorFocus() {
  const formRef = useRef<HTMLFormElement>(null);
  const focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(focusTimer.current), []);
  const focusFirstErrorField = useCallback((fieldName: string) => {
    clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(fieldName)
          : fieldName.replace(/["\\]/g, "\\$&");
      const container = form.querySelector<HTMLElement>(`[data-field-name="${escaped}"]`);
      const byId = form.querySelector<HTMLElement>(`[id="${escaped}"]`);
      const byName = form.querySelector<HTMLElement>(`[name="${escaped}"]`);
      const isFocusableControl = (node: Element | null): node is HTMLElement => {
        if (!(node instanceof HTMLElement)) return false;
        if (node.hasAttribute("aria-hidden") && node.getAttribute("aria-hidden") === "true") {
          return false;
        }
        if (node.tabIndex < 0) return false;
        if (node.classList.contains("sr-only") || node.classList.contains("hidden")) {
          return false;
        }
        if ("disabled" in node && (node as HTMLInputElement).disabled) return false;
        return true;
      };

      const rawTarget = byId || byName || container;
      const anchor = container || rawTarget;
      anchor?.scrollIntoView?.({ behavior: "smooth", block: "center" });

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
          searchRoot?.querySelector<HTMLElement>(
            "input:not([type='hidden']):not([tabindex='-1']):not([disabled]):not(.sr-only):not(.hidden), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [role='combobox']:not([tabindex='-1']), [role='button']:not([tabindex='-1']), [tabindex]:not([tabindex='-1'])",
          ) ?? (isFocusableControl(rawTarget) ? rawTarget : null);
      }

      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    }, 50);
  }, []);
  return { formRef, focusFirstErrorField };
}
