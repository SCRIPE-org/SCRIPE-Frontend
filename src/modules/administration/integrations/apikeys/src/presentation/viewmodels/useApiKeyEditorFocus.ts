"use client";

import { useLayoutEffect, useRef } from "react";

export function useApiKeyEditorFocus(editing: boolean, onClose: () => void) {
  const formRef = useRef<HTMLFormElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const intent = useRef<"open" | "return" | null>(null);

  useLayoutEffect(() => {
    const requested = intent.current;
    intent.current = null;
    if (requested === "open" && editing) {
      formRef.current
        ?.querySelector<HTMLElement>(
          'input:enabled:not([type="hidden"]):not([readonly]), textarea:enabled:not([readonly])',
        )
        ?.focus();
    } else if (requested === "return" && !editing && document.activeElement === document.body) {
      triggerRef.current?.focus();
    }
  }, [editing]);

  function requestFocus() {
    intent.current = "open";
  }

  function close(form: HTMLFormElement | null) {
    // A save can finish after navigation, loss of access or a replacement editor.
    if (!form?.isConnected || form !== formRef.current) return;
    if (form.contains(document.activeElement) || document.activeElement === document.body) {
      intent.current = "return";
    }
    onClose();
  }

  return { formRef, triggerRef, requestFocus, close, cancel: () => close(formRef.current) };
}
