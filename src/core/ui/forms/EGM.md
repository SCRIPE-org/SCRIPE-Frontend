# @core/ui/forms

## Overview

Reusable form builders, bilingual option editors, and structured weekly schedule pickers shared across module views and `GenericCrudView`.

## Interface

- **Generic Form (`./generic-form.tsx`)**: `GenericForm`, `FieldConfig`, `FieldOption`, `isFieldRequired`, `isFieldDisabled`
- **Weekly Schedule (`./weekly-schedule-picker.tsx`)**: `WeeklySchedulePicker`, `WeeklySchedulePickerProps`, `WeeklyScheduleValue`, `WeekdayOption`, `WEEKDAYS`, `formatWeeklyScheduleEn`, `formatWeeklyScheduleAr`, `isValidTimeRange`
- **Bilingual Options (`./bilingual-options-editor.tsx`, `./bilingual-options-parser.ts`)**: `BilingualOptionsEditor`, `BilingualOptionsEditorProps`, `BilingualOptionRow`, `parseBilingualOptions`, `serializeBilingualOptions`

## Invariants

- **Time-Range & IANA Timezone Discipline**: `WeeklySchedulePicker` validates `end > start` (`isValidTimeRange`), normalizes weekdays (`0..6`), resolves valid IANA timezone IDs via `@core/utils/timezone` (`isValidTimeZoneId`, `getBrowserLocalTimeZoneId`), and emits synchronized EN/AR summaries.
- **Conditional Field Evaluation**: `isFieldRequired` and `isFieldDisabled` evaluate dynamic `FieldConfig` predicates deterministically against active `formData`.

## Side Effects

- Updates controlled/uncontrolled form state in React and invokes consumer `onChange` / `onSubmit` callbacks.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/`
- Run: `scripe build frontend`
