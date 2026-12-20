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
- **Core Primitives (root `src/core/ui/*.tsx` — `88` files)**: `accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `chart`, `checkbox`, `code-editor-field`, `collapsible`, `collapsible-section`, `command`, `confirmation-dialog`, `context-menu`, `country-flag`, `creatable-combobox`, `currency-display-toggle`, `custom-calendar`, `date-picker`, `detail-row`, `dialog`, `drawer`, `dropdown-menu`, `empty-state`, `enhanced-toast`, `enhanced-toaster`, `error-boundary`, `error-message`, `export-interval-select`, `form`, `grouped-combobox`, `hover-card`, `image-upload-field`, `image-uploader`, `input`, `input-otp`, `label`, `lifecycle-timeline`, `loading-spinner`, `logo`, `matrix-cell`, `menubar`, `module-error-boundary`, `page-header`, `pagination`, `popover`, `progress`, `radio-group`, `scroll-area`, `search-select`, `select`, `separator`, `sheet`, `skeleton`, `slider`, `sonner`, `status-badge`, `switch`, `table`, `tabs`, `textarea`, `timezone-picker`, `tooltip`, `view-mode-switch`, `weekly-schedule-preview` (plus additional specialized/helper primitives in root `src/core/ui/`).

## Subdirectories & System Boundaries

- **charts**: [./charts/EGM.md](./charts/EGM.md) - `GenericChart` Chart.js bridge and tooltip primitives alongside Recharts (`@core/ui/chart`).
- **forms**: [./forms/EGM.md](./forms/EGM.md) - `GenericForm`, `WeeklySchedulePicker`, and `BilingualOptionsEditor`.
- **layout**: [./layout/EGM.md](./layout/EGM.md) - `ScripeMainLayout`, `DashboardLayout`, `AuthenticatedShellFrame`, and direction-aware rail/topbar controls.
- **navigation**: [./navigation/EGM.md](./navigation/EGM.md) - `DynamicNavigation` and `useDynamicNavigation`.
- **notification**: [./notification/EGM.md](./notification/EGM.md) - `NotificationBell` and `useNotificationViewModel`.
- **pages**: [./pages/EGM.md](./pages/EGM.md) - `NotAuthorizedView`.
- **rich-text-editor**: [./rich-text-editor/EGM.md](./rich-text-editor/EGM.md) - `RichTextEditor`, `EmailHtmlBlock`, and `sanitizeHTML`/`isValidURL`.
- **sileo-toast**: [./sileo-toast/EGM.md](./sileo-toast/EGM.md) - `sileo`/`toast` engine and `SileoToaster`.
- **tokens**: [./tokens/EGM.md](./tokens/EGM.md) - `BRAND_TOKENS`, `DARK_THEME`, and `LIGHT_THEME`.

## Global Invariants

- **Single UI Authority (`FE-019`/`FE-027`)**: Module views compose `@core/ui/*` primitives and never roll local button/card/dialog/QR/stat duplicates.
- **Tailwind 4.3.5 & `FE-037` Contrast**: All primitives use semantic `nx-*` surface/ink/border tokens (Tailwind v4 `nx-*/<alpha>` via `color-mix()` is valid), `rem`-based type/micro-copy (`>= 0.6875rem` / `11px` floor), and `min-h-*` text-bearing `Button` targets (`icon` stays fixed `h-10 w-10`), preserving WCAG AA contrast in Light, Dark, and RTL modes.

## Global Side Effects

- Renders Radix portals, prints via `window.print()`, opens external `noopener,noreferrer` links (`wa.me`, public QR pass), and manages toast/notification subscriptions.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/`
- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
