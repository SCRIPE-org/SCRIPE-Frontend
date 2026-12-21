# @core/crud/cells

## Overview

Domain-independent composable cell primitives (`CellIdentity`, `CellStatusDot`, `CellAvatar`, `CellNumeric`, `CellProgress`, `CellDate`) built over `@core/ui/*`, `@core/common/sanitize`, and `resolveIntlLocale` for `TanStackCrudTable` (`CrudColumn.render`) and specialized module tables across `SCRIPE-Frontend`.

## Interface & Security Contracts

- **Barrel (`./index.ts`)**: re-exports all 6 cell components and their prop/tone/format types (`./cellConstants.ts` exports shared `EMPTY_CELL_FALLBACK = "—"`).
- **6 Composable Primitives**:
  1. **`CellIdentity` (`./CellIdentity.tsx`)**: Two-line `primary` (`text-sm font-medium text-nx-ink`) + optional `secondary` (`text-xs text-nx-ink-3`) block with `leading` and `trailing` `React.ReactNode` slots. Validates `href` through `sanitizeHttpUrl(href, { allowRelative: true })` — unsafe schemes (`javascript:`, `vbscript:`, `data:`) and protocol-relative URLs (`//evil`, `/\evil`) fail closed to `null`, rendering `@core/ui/button` (`variant="link"`) when `onClick` is supplied or a plain `<span>` otherwise. Never pass raw encrypted IDs in `title`.
  2. **`CellStatusDot` (`./CellStatusDot.tsx`)**: `6px` indicator dot inside a quiet semantic `pill` (default) or borderless `inline` readout. Supports `tone`: `"neutral" | "accent" | "success" | "warning" | "danger" | "info"` (prototype-guarded via `Object.hasOwn(PILL_TONE_CLASSES, tone)`) and optional CSS `dotColor` override on the `6px` dot while preserving WCAG AA text contrast.
  3. **`CellAvatar` (`./CellAvatar.tsx`)**: Compact `@core/ui/avatar` (`size`: `"xs"` `20px`, `"sm"` `24px` default, `"md"` `32px`) paired with `name` and optional `subtitle`. Auto-derives 2-letter uppercase initials when `initials` is omitted and hardens `src` via `sanitizeAvatarSrc` (`stripAsciiControlChars` + raster-only base64 regex `png|jpeg|jpg|webp|gif|avif` or `sanitizeHttpUrl(..., { allowRelative: true })`), blocking `data:image/svg+xml` and script URLs into `<AvatarFallback>`.
  4. **`CellNumeric` (`./CellNumeric.tsx`)**: End-aligned (`align="end"` default, `"start"` opt-in) `tabular-nums` quantitative cell formatted via `Intl.NumberFormat` and `resolveIntlLocale(language)` (preserving Latin `0-9` digits in both EN and AR). Supports `format`: `"number" | "currency" | "percent" | "compact"` (`percent` expects `0..100` and divides by `100`), ISO `currency` (`"SAR"`, `"USD"`, `"EGP"`), `prefix`/`suffix` slots, `tone` (`"default" | "muted" | "positive" | "negative"`), `emphasize`, `dir="ltr"` numeric span, and `fallback` (`"—"`).
  5. **`CellProgress` (`./CellProgress.tsx`)**: Clamped `0..max` (default `100`) inline `@core/ui/progress` meter (`barWidthClassName="w-16"` default, `variant?: ProgressVariant`) paired with an optional `dir="ltr"` `tabular-nums` label (`showLabel = true`, custom `formatLabel`).
  6. **`CellDate` (`./CellDate.tsx`)**: Timezone- (`timeZone`, e.g. `"Asia/Riyadh"`) and locale-aware (`resolveIntlLocale`) semantic `<time dateTime={iso}>` cell using `parseUtcDate`, `Intl.DateTimeFormat`, and `Intl.RelativeTimeFormat`. Supports `format`: `"short" | "medium" | "datetime" | "relative" | "time"`, sets `suppressHydrationWarning={format === "relative"}` with full datetime `title` tooltip on relative timestamps, and accepts `leadingIcon`, `muted`, and `fallback`.

## Unlimited Composition & Domain-Zero Invariants

- **Arbitrary React Composition**: Consumers are never locked into rigid column templates. Any `CrudColumn.render(value, item, index)` can compose `Cell*` primitives with custom badges/chips/actions (`leading`, `trailing`, `secondary`, `prefix`, `suffix` all accept `React.ReactNode`) or return bespoke module JSX while keeping domain logic inside `src/modules/<module>/`.
- **Zero Domain Leakage**: `@core/crud/cells` contains zero `@modules/*` imports and zero CRM, Venue, Academy, Finance, or Billing domain assumptions.
- **Tailwind v4.3.5 & `FE-037` Clean**: Uses `--nx-*` and semantic HSL tokens (`success/15`, `warning/15`, `destructive/15`, `info/15`, Tailwind v4.3.5 slash-opacity syntax, `color-mix(in srgb, var(--nx-accent) 30%, transparent)`) with zero deprecated `<utility>-opacity-*` utilities or native HTML interactive bypasses.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/cells/`
- Run: `node .agents/skills/design-taste-frontend/scripts/lint.mjs SCRIPE-Frontend/src/core/crud/cells --app`
- Run: `scripe arch-check --target frontend --rules FE-037,FE-034`
