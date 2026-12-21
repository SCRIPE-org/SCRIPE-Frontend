/**
 * Zero-dependency Nexus chart token palette helpers.
 *
 * Colour comes from the global `--chart-1..8` categorical tokens defined in
 * `src/shell/globals.css` (both light and dark themes; the slot ORDER is the
 * CVD-safety mechanism). Consumers that only need token colours import from this
 * module so they never pull a charting runtime into their bundle.
 */

export const CHART_TOKEN_PALETTE = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-6))",
  "hsl(var(--chart-7))",
  "hsl(var(--chart-8))",
] as const;

/** Colour for a 1-based palette slot. Slots beyond 8 wrap around. */
export function chartColor(slot: number): string {
  const size = CHART_TOKEN_PALETTE.length;
  const index = (((Math.trunc(slot) - 1) % size) + size) % size;
  return CHART_TOKEN_PALETTE[index];
}

/** The first `count` slot colours, wrapping — for mapping over series. */
export function chartPalette(count: number): string[] {
  return Array.from({ length: count }, (_, i) => chartColor(i + 1));
}
