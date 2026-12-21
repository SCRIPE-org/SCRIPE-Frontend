# @core/ui Blueprint

## System Overview

Canonical Nexus design-system UI library (`@core/ui/*`) providing Radix-backed accessible primitives, flat-matte KPI/credential cards, row-detail drawers, authenticated shell layout, rich text editing, and theme-aware toast feedback.

## Local Interface & Invariants

- **Credential & Action Primitives**:
  - `QrPassCard` (`./qr-pass-card.tsx`): validates `VALID_QR_PNG_DATA_URI_REGEX` (`data:image/png;base64,...`), renders permanent `bg-white` scanner quiet zone, guards `publicUrl` via `isSafeExternalOrRelativeUrl`, and leaves `footerTokenPreview` optional (`null` by default for public verification passes).
  - `WhatsAppShareButton`, `sanitizeWhatsAppPhone` (`./whatsapp-share-button.tsx`): strips non-digits and opens `https://wa.me/...` with `noopener,noreferrer`.
  - `PrintActionButton` (`./print-action-button.tsx`): `print:hidden` trigger delegating to `onPrint` or `window.print()`.
- **KPI & Row-Detail Containers**:
  - `StatCard`, `StatGrid`, `StatTone` (`./stat-card.tsx`): semantic tone tokens (`neutral`, `success`, `warning`, `danger`, `info`) with explicit trend signs and responsive 2..5 column grids.
  - `DetailSheet`, `DetailSheetHeader`, `DetailSheetTabBar`, `DetailSheetBody`, `DetailSheetFooter` (`./detail-sheet.tsx`): logical `side` (`"start" | "end"`), width presets (`sm`..`xl`), visually hidden `SheetTitle`/`SheetDescription`, and `overscroll-contain` scroll body.
- **Core Primitives (root `src/core/ui/*.tsx` — `85` files)**: `accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `brand-icons`, `breadcrumb`, `button`, `calendar-choices`, `calendar-day-grid`, `card`, `chart`, `checkbox`, `collapsible`, `collapsible-section`, `command`, `confirmation-dialog`, `country-flag`, `creatable-combobox`, `currency-display-toggle`, `custom-calendar`, `date-picker`, `detail-row`, `detail-sheet`, `dialog`, `dropdown-menu`, `empty-state`, `enhanced-toast`, `enhanced-toaster`, `error-boundary`, `error-message`, `export-interval-select`, `filter-bar`, `form`, `grouped-combobox`, `image-upload-field`, `image-uploader`, `input`, `input-otp`, `label`, `lifecycle-timeline`, `loading-region`, `loading-spinner`, `logo`, `matrix-cell`, `module-error-boundary`, `otp-input-field`, `page-breadcrumbs`, `page-header`, `pagination`, `password-input`, `password-policy-checklist`, `password-policy-field`, `phone-input`, `popover`, `print-action-button`, `progress`, `qr-pass-card`, `radio-group`, `routing-progress-bar`, `scroll-area`, `search-input`, `section-state`, `select`, `separator`, `sheet`, `skeleton`, `skeleton-composites`, `slider`, `stat-card`, `status-badge`, `switch`, `table`, `tabs`, `textarea`, `timezone-picker`, `toggle`, `toggle-group`, `tooltip`, `tree-view`, `user-profile-dropdown`, `video-upload-field`, `weekly-schedule-preview`, `whatsapp-share-button` (plus helper modules in root `src/core/ui/`).

## Subdirectories & System Boundaries

- **data-exchange**: [./data-exchange/ReportExportDialog.tsx](./data-exchange/ReportExportDialog.tsx) - `ReportExportDialog` export modal primitive.
- **forms**: [./forms/EGM.md](./forms/EGM.md) - `GenericForm` (lazy-loading `PhoneInput`, `RichTextEditor`, and `ImageUploader` with `Suspense` `<Skeleton>` fallbacks), `WeeklySchedulePicker`, and `BilingualOptionsEditor`.
- **layout**: [./layout/EGM.md](./layout/EGM.md) - `ScripeMainLayout`, `DashboardLayout`, `AuthenticatedShellFrame`, and direction-aware rail/topbar controls (`layout/nexus/**` retained as frozen rollback reference).
- **notification**: [./notification/EGM.md](./notification/EGM.md) - `NotificationBell` and `useNotificationViewModel`.
- **pages**: [./pages/EGM.md](./pages/EGM.md) - `NotAuthorizedView`.
- **rich-text-editor**: [./rich-text-editor/EGM.md](./rich-text-editor/EGM.md) - `RichTextEditor`, `EmailHtmlBlock`, and `sanitizeHTML`/`isValidURL`.
- **sileo-toast**: [./sileo-toast/EGM.md](./sileo-toast/EGM.md) - `sileo`/`toast` engine and `SileoToaster`.
- **tokens**: [./tokens/EGM.md](./tokens/EGM.md) - `BRAND_TOKENS`, `DARK_THEME`, and `LIGHT_THEME`.

## Global Invariants

- **Single UI Authority (`FE-019`/`FE-027`)**: Module views compose `@core/ui/*` primitives and never roll local button/card/dialog/QR/stat duplicates.
- **Settings Decoupling (`SCRIPE-818`)**: Shared primitives (`avatar`, `badge`, `button`, `card`, `checkbox`, `creatable-combobox`, `custom-calendar`, `date-picker`, `grouped-combobox`, `input`, `label`, `loading-spinner`, `phone-input`, `radio-group`, `select`, `separator`, `switch`, `table`, `textarea`, `tree-view`) do not subscribe to `useSettings()`; spacing and radius variations flow from root `:where(html[data-spacing|data-radius])` custom properties overridden cleanly by table-level `[data-scripe-grid-surface][data-density]`.
- **Tailwind 4.3.5 & `FE-037` Contrast**: All primitives use semantic `nx-*` surface/ink/border tokens (Tailwind v4 `nx-*/<alpha>` via `color-mix()` is valid), `rem`-based type/micro-copy (`>= 0.6875rem` / `11px` floor), and `min-h-*` text-bearing `Button` targets (`icon` stays fixed `h-10 w-10`), preserving WCAG AA contrast in Light, Dark, and RTL modes.

## Global Side Effects

- Renders Radix portals, prints via `window.print()`, opens external `noopener,noreferrer` links (`wa.me`, public QR pass), and manages toast/notification subscriptions.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/`
- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
