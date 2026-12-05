# hrms/schedules Blueprint

## System Overview

Work pattern and shift library (`WorkSchedulesView`, `ShiftTemplatesView`) implemented on `TanStackCrudTable` (`renderExpandedRow` + `WeeklySchedulePreview`), `usePermission(WORK_SCHEDULE_* / SHIFT_TEMPLATE_*)`, and Sileo `useEnhancedToast` ViewModel feedback.
