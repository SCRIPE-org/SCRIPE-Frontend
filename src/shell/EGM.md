# src/shell Blueprint

## Overview

Application shell stylesheet stack (`fonts.css`, `globals.css`, `adaptive-shell.css`), Vite 8 route boundary modules (`Layout.tsx`, `Loading.tsx`, `Error.tsx`), and SSR/pre-paint document bootstrap (`server/document.ts`, `server/pre-paint.ts`).

## Interface & Contracts

- **Font Assets (`./fonts.css`, `public/fonts/`)**:
  - Active self-hosted assets (`22` files): `7` `Cairo` TTFs (`300..900`, `ascent-override: 106%; descent-override: 34%; line-gap-override: 0%;`), `13` `Inter_18pt` TTFs (`300..900` normal + `300..800` italic), and `2` `OpenDyslexic` `.woff` files (`buildA11yTypographyCss.ts`, locked by `proxy-security-headers.test.ts`).
  - `42` dead unreferenced static TTFs (`14,262,360` B) removed; `server/document.ts` injects a single locale-conditional `<link rel="preload" as="font">` via `__SCRIPE_FONT_PRELOAD__`. Variable `.woff2` transcode remains deferred until local `woff2_compress` / `fontTools` tooling is provisioned.
- **Canonical CSS (`./globals.css`, `./adaptive-shell.css`)**:
  - Keeps `@import "tailwindcss" source("../");` at top (`FE-048`, verified by `globals-css-source-scope.test.ts`).
  - Semantic `rem` type scale (`--text-kpi..--text-micro`), 3-step `html[data-density="compact|default|comfortable"]` tokens in `rem` (`2.25rem / 2.75rem / 3.25rem` = `36 / 44 / 52px` at the `16px` root, scaling with `--font-size-base`; `TanStackCrudTable` virtualizer estimates fixed `36 / 44 / 52px`), Arabic `:lang(ar)` `letter-spacing: 0 !important` ligature protection with LTR/code/mono exemptions, and unified `0.01ms` reduced-motion overrides.
- **Pre-Paint (`server/pre-paint.ts`)**:
  - Stamps `data-shell="adaptive"` unconditionally, purges stale `scr_shell_mode`, removes legacy cosmetic attributes (`data-dark-bg-theme`, `data-light-bg-theme`, `data-secondary-theme`, `data-theme`), and reads `scr_pref_theme` (never promoted into `localStorage.theme`), `scr_pref_density` (default `"comfortable"`, `"spacious"` normalized to `"comfortable"`), `scr_pref_reduced_motion`, and `scripe-settings*` `fontSize`/`highContrast`/`reducedMotion`.
- **Service Worker (`public/sw.js`)**: `CACHE_VERSION = "scripe-v4-static-only"`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend build && pnpm --dir SCRIPE-Frontend typecheck`
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/shell/ server/`
- Run: `scripe arch-check --target frontend --changed --base origin/development`
