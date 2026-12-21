import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@core/common/utils";

// A badge is a READING, not a control. It never hovers, never lifts, never
// casts a shadow, and never wears a fill weight that could be mistaken for a
// button.
//
// One skin: a pill with a same-hue hairline and a 15% wash. The ten legacy
// workspace `badgeStyle` skins (modern, glass, neon, gradient, outlined,
// filled, minimal, pill, square) were retired with the cosmetic settings
// decoupling — the shared primitive no longer subscribes to workspace
// settings, so every badge renders identically in both shells.
//
// The `badge` class stays on the root: globals.css hangs the moderate-animation
// entrance off it. Badges are non-interactive spans, so there are no hover
// classes anywhere in this file; the transition only smooths dynamic status
// flips. Focus (for the rare focusable composition) is :focus-visible with the
// --nx-focus lit-edge ring.
const badgeVariants = cva(
  "badge inline-flex items-center gap-1 whitespace-nowrap rounded-full border align-middle px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors duration-nx-standard motion-reduce:transition-none focus-visible:outline-none focus-visible:shadow-nx-focus [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        // The workspace accent chip — wash fill, accent text, same-hue
        // hairline. --nx-accent is a complete colour, not an hsl triplet, so
        // its tint ladder is written with color-mix rather than slash-alpha
        // (which Tailwind would silently drop on a var-valued colour).
        default:
          "border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash text-nx-accent",
        accent:
          "border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash text-nx-accent",
        secondary: "border-nx-line bg-nx-raised text-nx-ink-2",
        neutral: "border-nx-line bg-nx-raised text-nx-ink-2",
        destructive: "border-destructive/30 bg-destructive/15 text-destructive",
        danger: "border-destructive/30 bg-destructive/15 text-destructive",
        outline: "border-nx-line-hi bg-transparent text-nx-ink",
        // Status variants — the global measured status tokens (which the
        // --nx- status vars alias); the hsl-triplet form keeps the slash-
        // alpha tint ladder working. Same tint treatment as default:
        // 15% fill, 30% hairline, hue-strength text.
        success: "border-success/30 bg-success/15 text-success",
        error: "border-destructive/30 bg-destructive/15 text-destructive",
        warning: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
        info: "border-info/30 bg-info/15 text-info",
        pending: "border-warning-strong/30 bg-warning-strong/15 text-nx-warning-strong",
        // Active/Inactive variants
        active: "border-success/30 bg-success/15 text-success",
        inactive: "border-nx-line bg-nx-raised text-nx-ink-3",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}

export { Badge, badgeVariants };
