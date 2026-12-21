"use client";

import * as React from "react";
import * as SeparatorPrimitive from "@radix-ui/react-separator";
import { cn } from "@core/common/utils";

// The separator is the quietest line in the system: the hairline token, never
// more than one device-pixel. Its margin rhythm rides `--nx-sep-gap` mapped
// from `:where(html[data-spacing])` in globals.css, so Separator no longer
// subscribes to workspace settings directly.
const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>
>(({ className, orientation = "horizontal", decorative = true, ...props }, ref) => {
  const isVertical = orientation === "vertical";

  return (
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-nx-line",
        isVertical
          ? "mx-[var(--nx-sep-gap,1rem)] h-full w-px"
          : "my-[var(--nx-sep-gap,1rem)] h-px w-full",
        className,
      )}
      {...props}
    />
  );
});
Separator.displayName = SeparatorPrimitive.Root.displayName;

export { Separator };
