"use client";

import * as React from "react";
import { cn } from "@core/common/utils";
import { fieldVariants, READ_ONLY_FIELD } from "./input";

// Same field surface as Input — one cva, two elements — including the error,
// disabled and read-only states. Resizing is block-axis only: a textarea that
// can be dragged wider breaks every two-column form it sits in.
const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          // sizing stays textarea-specific; the surface is shared
          "min-h-20 resize-y px-3 py-2 text-base leading-relaxed md:text-sm",
          fieldVariants(),
          "focus-visible:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_75%,var(--nx-accent))] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--nx-accent-fill)_20%,transparent)]",
          READ_ONLY_FIELD,
          // read-only and disabled bodies are fixed text regions, not resizable controls
          "read-only:enabled:resize-none disabled:resize-none",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
