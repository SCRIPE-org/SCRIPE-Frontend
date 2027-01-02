"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";

export interface AuthOtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string | null;
  errorNonce?: number;
  success?: boolean;
  size?: "md" | "sm";
  autoFocus?: boolean;
  ariaLabel?: string;
  idPrefix?: string;
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function digitsOnly(raw: string): string {
  return raw.replace(/\D+/g, "");
}

/**
 * Accessible 6-digit (3 + 3 grouped) OTP input with sliding lime focus ring,
 * digit pop animation, paste distribution, keyboard navigation, error shake +
 * clear + refocus, success check morph, and isolated LTR ordering inside RTL UIs.
 */
export function AuthOtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  error = null,
  errorNonce = 0,
  success = false,
  size = "md",
  autoFocus = false,
  ariaLabel = "Verification code",
  idPrefix,
  className,
}: AuthOtpInputProps) {
  const reactId = useId();
  const baseId = idPrefix ?? `auth-otp-${reactId}`;
  const containerRef = useRef<HTMLElement | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const lastCompletedRef = useRef<string | null>(null);
  const lastErrorNonceRef = useRef<number>(errorNonce);

  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [poppingIndex, setPoppingIndex] = useState<number>(-1);

  const cleanValue = digitsOnly(value).slice(0, length);
  const cells = Array.from({ length }, (_, idx) => cleanValue[idx] ?? "");
  const splitAt = Math.ceil(length / 2);
  const isComplete = cleanValue.length === length;

  const updateRingPosition = useCallback((index: number) => {
    const ring = ringRef.current;
    const container = containerRef.current;
    const target = inputRefs.current[index];
    if (!ring || !container || !target) {
      if (ring) ring.classList.remove("on");
      return;
    }
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    ring.style.width = `${tRect.width}px`;
    ring.style.transform = `translateX(${tRect.left - cRect.left}px)`;
    ring.classList.add("on");
  }, []);

  useLayoutEffect(() => {
    if (focusedIndex >= 0 && !success) {
      updateRingPosition(focusedIndex);
    } else if (ringRef.current) {
      ringRef.current.classList.remove("on");
    }
  }, [focusedIndex, success, updateRingPosition]);

  useEffect(() => {
    if (focusedIndex < 0) return;
    const onResize = () => updateRingPosition(focusedIndex);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [focusedIndex, updateRingPosition]);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const timer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [autoFocus, disabled]);

  // Reset completion guard when value drops below length
  useEffect(() => {
    if (cleanValue.length < length) {
      lastCompletedRef.current = null;
    }
  }, [cleanValue.length, length]);

  // Trigger shake, clear, and refocus whenever errorNonce increments
  useEffect(() => {
    if (errorNonce === lastErrorNonceRef.current) return;
    lastErrorNonceRef.current = errorNonce;
    if (!error) return;

    const reduce = prefersReducedMotion();
    const container = containerRef.current;
    if (!reduce && container) {
      container.classList.remove("is-error");
      void container.offsetWidth;
      container.classList.add("is-error");
    }
    lastCompletedRef.current = null;

    const timer = window.setTimeout(
      () => {
        onChange("");
        inputRefs.current[0]?.focus();
      },
      reduce ? 40 : 420,
    );
    return () => window.clearTimeout(timer);
  }, [errorNonce, error, onChange]);

  const emitChange = (nextRaw: string) => {
    const next = digitsOnly(nextRaw).slice(0, length);
    onChange(next);
    if (next.length === length && !disabled && !success && lastCompletedRef.current !== next) {
      lastCompletedRef.current = next;
      onComplete?.(next);
    }
  };

  const focusCell = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const triggerPop = (index: number) => {
    if (prefersReducedMotion()) return;
    setPoppingIndex(index);
    window.setTimeout(() => {
      setPoppingIndex((curr) => (curr === index ? -1 : curr));
    }, 300);
  };

  const handleCellChange = (index: number, raw: string) => {
    if (disabled || success) return;
    const digits = digitsOnly(raw);
    if (!digits) {
      const nextCells = [...cells];
      nextCells[index] = "";
      emitChange(nextCells.join(""));
      return;
    }

    const nextCells = [...cells];
    let cursor = index;
    for (const ch of digits) {
      if (cursor >= length) break;
      nextCells[cursor] = ch;
      cursor += 1;
    }
    triggerPop(Math.min(index, length - 1));
    emitChange(nextCells.join(""));
    if (cursor < length) {
      focusCell(cursor);
    } else {
      focusCell(length - 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || success) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      const nextCells = [...cells];
      if (nextCells[index]) {
        nextCells[index] = "";
        emitChange(nextCells.join(""));
      } else if (index > 0) {
        nextCells[index - 1] = "";
        emitChange(nextCells.join(""));
        focusCell(index - 1);
      }
      return;
    }
    if (e.key === "Delete") {
      e.preventDefault();
      const nextCells = [...cells];
      nextCells[index] = "";
      emitChange(nextCells.join(""));
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusCell(index - 1);
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      focusCell(index + 1);
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      focusCell(0);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      focusCell(length - 1);
    }
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled || success) return;
    e.preventDefault();
    const pasted = digitsOnly(e.clipboardData.getData("text"));
    if (!pasted) return;
    const startAt = pasted.length >= length ? 0 : index;
    const nextCells = [...cells];
    let cursor = startAt;
    for (const ch of pasted) {
      if (cursor >= length) break;
      nextCells[cursor] = ch;
      cursor += 1;
    }
    emitChange(nextCells.join(""));
    focusCell(Math.min(cursor, length - 1));
  };

  const renderCell = (index: number) => {
    const val = cells[index];
    const isFilled = val.length > 0;
    const delayStyle = success ? ({ "--d": `${index * 45}ms` } as React.CSSProperties) : undefined;
    return (
      <Input
        key={`${baseId}-${index}`}
        id={`${baseId}-${index}`}
        ref={(el) => {
          inputRefs.current[index] = el;
        }}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={index === 0 ? length : 1}
        autoComplete={index === 0 ? "one-time-code" : "off"}
        value={val}
        disabled={disabled || success}
        aria-label={`${ariaLabel} ${index + 1} / ${length}`}
        aria-invalid={error ? true : undefined}
        className={cn(
          "border-[1.5px] p-0 text-center",
          isFilled && "filled",
          poppingIndex === index && "pop",
        )}
        style={delayStyle}
        onFocus={() => setFocusedIndex(index)}
        onBlur={() => setFocusedIndex((curr) => (curr === index ? -1 : curr))}
        onChange={(e) => handleCellChange(index, e.target.value)}
        onKeyDown={(e) => handleKeyDown(index, e)}
        onPaste={(e) => handlePaste(index, e)}
      />
    );
  };

  const firstGroup = Array.from({ length: splitAt }, (_, i) => i);
  const secondGroup = Array.from({ length: length - splitAt }, (_, i) => i + splitAt);

  return (
    <div className={className}>
      <fieldset
        ref={(el) => {
          containerRef.current = el;
        }}
        dir="ltr"
        aria-label={ariaLabel}
        className={cn(
          "otp m-0 border-0 p-0",
          size === "sm" && "otp-sm",
          isComplete && "is-complete",
          Boolean(error) && "is-error",
          success && "is-success",
        )}
      >
        <div className="otp-ring" ref={ringRef} aria-hidden="true" />
        <div className="otp-group">{firstGroup.map(renderCell)}</div>
        {secondGroup.length > 0 ? (
          <>
            <span className="otp-sep" aria-hidden="true" />
            <div className="otp-group">{secondGroup.map(renderCell)}</div>
          </>
        ) : null}
        <div className="otp-check" aria-hidden="true">
          <Check className="h-6 w-6" strokeWidth={2.6} />
        </div>
      </fieldset>

      <output
        className={cn("otp-msg block", error && "on", success && "on good")}
        aria-live="polite"
      >
        {error ?? ""}
      </output>
    </div>
  );
}
