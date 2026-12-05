# @core/ui/tokens

## Overview

Design token constants (`BRAND_TOKENS`, `DARK_THEME`, `LIGHT_THEME`, `ThemeTokens`) for dark/light full-bleed authentication and onboarding surfaces.

## Interface

- **Exports (`./brand.ts`)**: `BRAND_TOKENS`, `BrandTokens`, `DARK_THEME`, `LIGHT_THEME`, `ThemeTokens`

## Invariants

- **Contrast Pairing Law**: Signal Lime fills (`#C6FF00`) always pair with Ink foreground (`accentContrast: "#0B0D10"`), never white; Light theme accent (`#4C6200`) meets WCAG contrast on light surfaces.
- **Flat-Matte Compliance**: Gradient-shaped keys (`gradient.cta`, `gradient.step`, `gradient.heroText`) render solid flat colors for backwards API compatibility without visible button gradients.

## Side Effects

- None (pure immutable TypeScript constants).

## Verification

- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
