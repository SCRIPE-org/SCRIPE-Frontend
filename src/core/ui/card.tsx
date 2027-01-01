import * as React from "react";
import { cn } from "@core/common/utils";

/**
 * Card — the matte slab
 *
 * A card is structure, not furniture: a hairline edge on a surface step, and
 * nothing else at rest. Spacing and hover variations ride root CSS attributes
 * (`[data-spacing]`, `[data-hover-effect-*]`) emitted by `dom-applicator.ts`,
 * so Card no longer subscribes to workspace settings directly.
 */

const CARD_BASE = "card rounded-nx-lg text-nx-ink";

// Scoped to the two properties a card actually moves.
const CARD_MOTION =
  "transition-[border-color,background-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Opt-in hover edge brightening for clickable/navigable cards (default: false). */
  interactive?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        CARD_BASE,
        CARD_MOTION,
        "border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
        interactive && "hover:border-nx-line-hi",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-col space-y-1.5 p-[var(--nx-card-pad,1.5rem)]", className)}
      {...props}
    />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => (
    // Scales via root `html { font-size: var(--font-size-base) }` (no double fontSize read).
    <h3
      ref={ref}
      className={cn("text-balance text-lg font-semibold leading-none tracking-tight", className)}
      {...props}
    >
      {children}
    </h3>
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  // Scales via root `html { font-size: var(--font-size-base) }` (no double fontSize read).
  <p
    ref={ref}
    className={cn("text-pretty text-sm leading-relaxed text-nx-ink-2", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("p-[var(--nx-card-pad,1.5rem)] pt-0", className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-center p-[var(--nx-card-pad,1.5rem)] pt-0", className)}
      {...props}
    />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
export type { CardProps };
