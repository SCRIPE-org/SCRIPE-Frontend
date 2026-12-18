"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@core/common/utils";

/**
 * Canonical Candidate A Skeleton (`SCRIPE-813` / `SCR-2` Option 1: Shadcn CSS + `@radix-ui/react-slot`).
 *
 * A skeleton names the silhouette of what is arriving:
 * - `shape`: `block | text | title | circle | control | chip`
 * - `lines`: multi-line text stacks where the trailing line settles at `w-3/5` (zero `<br>`)
 * - `loading` / `asChild` / single-element child wrapping: wraps children through `@radix-ui/react-slot`
 *   with `aria-hidden="true"`, `inert`, `tabIndex={-1}`, and hidden innards while loading, then renders
 *   children verbatim once `loading={false}`
 * - Motion & theme safety: calm `motion-safe:animate-pulse` over `bg-nx-raised-2` (stops completely
 *   under OS `prefers-reduced-motion: reduce` and `[data-reduced-motion="true"]`)
 */
const SKELETON_SHAPES = {
  /** Default — an unopinionated slab sized by caller utilities. */
  block: "rounded-nx-md",
  /** One line of body copy. */
  text: "h-4 rounded-nx-sm",
  /** A heading line: taller, and short of the measure by default. */
  title: "h-6 w-1/3 rounded-nx-sm",
  /** Avatars and icon slots. Pair with explicit dimensions (e.g. `h-10 w-10`). */
  circle: "aspect-square rounded-full",
  /** Button, input, or select control box. */
  control: "h-10 rounded-nx-control",
  /** Compact badge / status pill. */
  chip: "h-5 w-16 rounded-full",
} as const;

/** Supported canonical skeleton geometry variants. */
export type SkeletonShape = keyof typeof SKELETON_SHAPES;

/** Props accepted by the canonical {@link Skeleton} primitive. */
export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controls child-wrapping visibility (`false` renders children directly). Defaults to `true`. */
  loading?: boolean;
  /** Silhouette of the content being replaced. Defaults to `"block"`. */
  shape?: SkeletonShape;
  /** Number of lines rendered when `shape="text"`. Ignored by other shapes. */
  lines?: number;
  /** Explicit `@radix-ui/react-slot` toggle for wrapping a single element child. Defaults to auto when a single element child is passed. */
  asChild?: boolean;
}

const SKELETON_SURFACE_CLASS =
  "motion-safe:animate-pulse [html[data-reduced-motion='true']_&]:animate-none select-none pointer-events-none bg-nx-raised-2";

const SLOT_INVISIBLE_CHILDREN_CLASS =
  "text-transparent [&>*]:invisible [&::before]:invisible [&::after]:invisible";

function Skeleton({
  className,
  shape = "block",
  lines = 1,
  loading = true,
  asChild,
  children,
  ...props
}: SkeletonProps) {
  if (!loading) {
    return <>{children ?? null}</>;
  }

  // Skeletons are decorative by default (`<LoadingRegion>` owns screen-reader status).
  // Preserve explicit standalone labeling when a legacy caller sets aria-label/labelledby/role.
  const isDescribed =
    props["aria-label"] !== undefined ||
    props["aria-labelledby"] !== undefined ||
    props.role !== undefined;

  const hasSingleElementChild = React.isValidElement(children) && children.type !== React.Fragment;
  const shouldUseSlot = Boolean(asChild ?? hasSingleElementChild);

  if (shouldUseSlot && hasSingleElementChild) {
    return (
      <Slot
        aria-hidden={isDescribed ? undefined : true}
        tabIndex={-1}
        inert={true}
        data-skeleton="slot"
        className={cn(
          SKELETON_SURFACE_CLASS,
          SLOT_INVISIBLE_CHILDREN_CLASS,
          SKELETON_SHAPES[shape],
          className,
        )}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  if (shape === "text" && lines > 1) {
    return (
      <div
        aria-hidden={isDescribed ? undefined : true}
        data-skeleton="lines"
        className={cn("flex w-full flex-col gap-2", className)}
        {...props}
      >
        {Array.from({ length: lines }, (_, index) => (
          <div
            key={index}
            className={cn(
              SKELETON_SURFACE_CLASS,
              SKELETON_SHAPES.text,
              index === lines - 1 ? "w-3/5" : "w-full",
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden={isDescribed ? undefined : true}
      data-skeleton="box"
      className={cn(SKELETON_SURFACE_CLASS, SKELETON_SHAPES[shape], className)}
      {...props}
    />
  );
}

export { Skeleton };
