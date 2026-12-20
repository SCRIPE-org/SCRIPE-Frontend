# @core/ui/tokens

## Overview

Design token constants (`BRAND_TOKENS`, `DARK_THEME`, `LIGHT_THEME`, `ThemeTokens`) for dark/light full-bleed authentication and onboarding surfaces.

## Interface

- **Exports (`./brand.ts`)**: `BRAND_TOKENS`, `BrandTokens`, `DARK_THEME`, `LIGHT_THEME`, `ThemeTokens`

## Invariants

- **Contrast Pairing Law**: Signal Lime fills (`#C6FF00`) always pair with Ink foreground (`accentContrast: "#0B0D10"`), never white; Light theme accent (`#4C6200`) meets WCAG contrast on light surfaces.
- **Flat-Matte Compliance**: Gradient-shaped keys (`gradient.cta`, `gradient.step`, `gradient.heroText`) render solid flat colors for backwards API compatibility without visible button gradients.
- **Typography, Density & Motion Contracts (`src/shell/globals.css`)**:
  - **Semantic Type Scale (`@theme inline`)**: `--text-kpi` (`1.5rem`), `--text-page-title` (`1.375rem`), `--text-section` (`1rem`), `--text-body` (`0.875rem`), `--text-label` (`0.8125rem`), `--text-caption` (`0.75rem`), `--text-micro` (`0.6875rem`).
  - **Canonical 3-Density Ladder (`html[data-density]`)**: `--nx-density-{row-h,head-h,cell-py,cell-px,control-h,card-p,gap}` in `rem` for `"compact" | "default" | "comfortable"` (default `"comfortable"` / `3.25rem` = `52px` at the `16px` root; scales proportionally with `--font-size-base`, e.g., `42.25px` at `xs` `13px` and `71.5px` at `xl` `22px`, whereas `TanStackCrudTable` virtualizer estimates fixed `36 / 44 / 52px` — dynamic measurement parity is deferred follow-up).
  - **Reduced Motion Contract**: Both `@media (prefers-reduced-motion: reduce)` and `html[data-reduced-motion="true"]` snap transitions/animations to `0.01ms` (`animation-iteration-count: 1`) so JS `transitionend`/`animationend` events still complete cleanly.

## Side Effects

- None (pure immutable TypeScript constants).

## Verification

- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
