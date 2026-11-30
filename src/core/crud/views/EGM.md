# @core/crud/views

## Overview
Non-tabular CRUD layout sections (`CrudCardGridSection`, `CrudSplitPaneSection`, `CrudCalendarSection`) rendered by `GenericCrudView` view-mode switches.

## Interface
- **Barrel (`./index.ts`)**: re-exports `./CrudCardGridSection`, `./CrudSplitPaneSection`, `./CrudCalendarSection`
- **Exports**:
  - `CrudCardGridSection`, `CrudCardGridSectionProps<TItem>` (`./CrudCardGridSection.tsx`)
  - `CrudSplitPaneSection`, `CrudSplitPaneSectionProps<TItem>` (`./CrudSplitPaneSection.tsx`)
  - `CrudCalendarSection`, `CrudCalendarSectionProps<TItem>`, `CrudCalendarLayout` (`"agenda-cards" | "month-grid"`) (`./CrudCalendarSection.tsx`)

## Invariants
- **Timezone-Aware Calendar Bucketing**: `CrudCalendarSection` validates `timeZone` with `isValidTimeZoneId` and formats Gregorian Latin-digit date keys (`calendar: "gregory"`, `numberingSystem: "latn"`).
- **Responsive Mobile Fallbacks**: `month-grid` falls back cleanly to an agenda representation on compact viewports without horizontal overflow.
- **Nexus Flat-Matte Tokens**: Sections use `nx-*` semantic surface and border tokens (Tailwind 3.4.17 compliant).

## Side Effects
- Manages local selected-pane and calendar month navigation state and invokes `onCalendarMonthChange` and `renderRowActionButtons`.

## Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `scripe build frontend`
