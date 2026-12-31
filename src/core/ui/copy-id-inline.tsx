"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";

export interface CopyIdInlineProps {
  /** Exact public identifier/prefix to copy (never pass secrets). */
  readonly value: string;
  /** Visual text shown inline (defaults to `value`). */
  readonly displayValue?: string;
  /** Accessible label for the copy action button. */
  readonly copyLabel: string;
  /** Accessible label announced briefly after successful copy. */
  readonly copiedLabel: string;
  /** Optional trailing ellipsis after displayed prefix. */
  readonly ellipsis?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

/**
 * Borderless inline monospace identifier paired with a subtle ghost copy trigger.
 * Keeps dense tables clean without bulky bordered pills colliding across columns.
 */
export function CopyIdInline({
  value,
  displayValue,
  copyLabel,
  copiedLabel,
  ellipsis = false,
  className,
  testId,
}: CopyIdInlineProps) {
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => setCopied(false));
  };

  const shown = displayValue ?? value;

  return (
    <span
      data-testid={testId}
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-1 whitespace-nowrap",
        className,
      )}
    >
      <bdi
        dir="ltr"
        title={shown}
        className="min-w-0 truncate font-mono text-xs font-normal text-nx-ink-2 tabular-nums"
      >
        {shown}
        {ellipsis ? "…" : null}
      </bdi>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleCopy}
        aria-label={copied ? copiedLabel : copyLabel}
        data-stop-row-click="true"
        className="size-8 min-h-0 shrink-0 rounded-md p-0 text-nx-ink-3 hover:bg-nx-hover hover:text-nx-ink sm:size-6"
      >
        {copied ? (
          <Check className="size-3 text-nx-success" aria-hidden="true" />
        ) : (
          <Copy className="size-3" strokeWidth={1.75} aria-hidden="true" />
        )}
      </Button>
    </span>
  );
}
