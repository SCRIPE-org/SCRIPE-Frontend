# @core/crud/views

## Overview

Non-tabular CRUD layout sections (`CrudCardGridSection`, `CrudSplitPaneSection`, `CrudCalendarSection`) rendered by `GenericCrudView` view-mode switches (`CardGrid`, `SplitPane`, `Calendar`).

## Interface

- **Barrel (`./index.ts`)**: re-exports `./CrudCardGridSection`, `./CrudSplitPaneSection`, `./CrudCalendarSection`.
- **Exports**:
  - `CrudCardGridSection`, `CrudCardGridSectionProps<TItem>` (`./CrudCardGridSection.tsx`) - Responsive `1 / 2 / 3`-column matte card grid invoking 2-arg `col.render(rawVal, row, idx)` with `tabular-nums` and logical `col.align`.
  - `CrudSplitPaneSection`, `CrudSplitPaneSectionProps<TItem>` (`./CrudSplitPaneSection.tsx`) - `5 / 7`-column master-detail workspace using an accessible `@core/ui/button` row-selection overlay (`pointer-events-none` content wrapper with `[&_a]:pointer-events-auto [&_button]:pointer-events-auto` so nested actions never conflict with pane selection).
  - `CrudCalendarSection`, `CrudCalendarSectionProps<TItem>`, `CrudCalendarLayout` (`"agenda-cards" | "month-grid"`) (`./CrudCalendarSection.tsx`).

## Invariants

- **Timezone-Aware Calendar Bucketing & RTL Parity**: `CrudCalendarSection` validates `timeZone` with `isValidTimeZoneId` and formats Gregorian Latin-digit date keys (`calendar: "gregory"`, `numberingSystem: "latn"`); all sections apply `dir={direction}` and localized empty/fallback copy via `useCrudI18n`.
- **Responsive Mobile Fallbacks**: `month-grid` falls back cleanly to an agenda representation on compact viewports without horizontal overflow.
- **Nexus Flat-Matte Tokens (`FE-037`)**: Sections use `nx-*` semantic surface and border tokens (`color-mix(in srgb, var(--nx-accent) 30%, transparent)` for active/today highlights, Tailwind 3.4.17 compliant).

## Side Effects

- Manages local selected-pane and calendar month navigation state and invokes `onSelectId`, `onCalendarMonthChange`, and `renderRowActionButtons`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/views/`
- Run: `scripe build frontend`
