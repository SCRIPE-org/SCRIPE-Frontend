# @core/ui/rich-text-editor

## Overview

Rich text and email template authoring editor (`RichTextEditor`) with toolbar controls, variable insertion, email HTML block extension, and HTML/URL sanitization.

## Interface

- **Barrel (`./index.ts`)**: `RichTextEditor`, `RichTextEditorProps`, `EditorToolbar`, `ToolbarButton`, `EditorColorPicker`, `LinkPopover`, `ImageInsert`, `HeadingDropdown`, `VariablePicker`, `DEFAULT_VARIABLES`, `ColorPickerField`, `ButtonDesigner`, `SocialBlock`, `EmailHtmlBlock`, `EmailHtmlBlockView`, `sanitizeHTML`, `isValidURL`

## Invariants

- **Mandatory Sanitization**: All HTML fragments and external links pass through `sanitizeHTML` and `isValidURL` (`./sanitize.ts`) to prevent XSS and unsafe `javascript:`/`data:` URLs.

## Side Effects

- Mutates editor document state and invokes `onChange` with sanitized HTML output.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/`
- Run: `scripe build frontend`
