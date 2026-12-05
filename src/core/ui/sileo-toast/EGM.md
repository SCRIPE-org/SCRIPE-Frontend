# @core/ui/sileo-toast

## Overview

Nexus-themed toast notification engine (`sileo`, `toast`, `SileoToaster`) providing RTL-aware placement, safe action URL validation, and active toast subscription.

## Interface

- **Barrel (`./index.ts`)**: re-exports `./types`, `./sileo-toast`, `./sileo-toaster`
- **Exports**:
  - `./sileo-toast.ts`: `toast`, `sileo`, `NEXUS_SILEO_STYLES`, `getResolvedThemeFill`, `resolveSafeActionHref`, `subscribeActiveToasts`, `getActiveToasts`, `setActiveToasterOptions`, `setActiveToasterFill`
  - `./sileo-toaster.tsx`: `SileoToaster`, `resolveRtlPosition`

## Invariants

- **Safe Action URL Validation**: `resolveSafeActionHref` validates toast action links before navigation, rejecting unsafe schemes.
- **RTL & Theme Parity**: `resolveRtlPosition` mirrors viewport corner placement in RTL mode; `getResolvedThemeFill` resolves Nexus surface fills dynamically across Dark and Light themes.

## Side Effects

- Maintains module-level active toast subscriber registry and mutates DOM toast portal via `SileoToaster`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/sileo-toast/`
- Run: `scripe build frontend`
