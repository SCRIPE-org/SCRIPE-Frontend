import { buildCsvBlobWithBom, neutralizeCsvFormulaValue } from "@core/common/file-download";
import { decodeCustomFieldName } from "../customFieldsExtension";
import type {
  DataGridColumn,
  DataGridFilterChip,
  DataGridFilterField,
  DataGridFilterGroup,
  DataGridFilterOperator,
} from "./types";

const PRESENTATION_MODE_ACTION_ID_RE =
  /^(?:presentation[-_]?mode|record[-_]?host|open[-_]?in[-_]?(?:sheet|drawer|split|dialog|modal|page)|view[-_]?as[-_]?(?:sheet|split|dialog))$/i;

const PRESENTATION_MODE_LABEL_RE =
  /^(?:presentation mode|record display mode|open in (?:side sheet|drawer|split view|dialog|modal)|switch presentation mode)$/i;

/**
 * Builds a case-insensitive (`OrdinalIgnoreCase`) Field-Level Security (FLS) predicate
 * unifying `useIsFieldRestricted(resource)` with optional explicit `restrictedFields`,
 * custom-field `__cf__` prefix decoding, and dotted nested field paths (`profile.salary`).
 */
export function createDataGridFieldRestrictionChecker(params: {
  isResourceFieldRestricted?: (fieldName: unknown) => boolean;
  explicitRestrictedFields?: ReadonlyArray<string>;
}): (fieldName: unknown) => boolean {
  const { isResourceFieldRestricted, explicitRestrictedFields } = params;

  const normalizedExplicit = new Set<string>();
  if (explicitRestrictedFields) {
    for (const raw of explicitRestrictedFields) {
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim().toLowerCase();
      if (!trimmed) continue;
      normalizedExplicit.add(trimmed);
      const decoded = decodeCustomFieldName(raw)?.trim().toLowerCase();
      if (decoded) normalizedExplicit.add(decoded);
    }
  }

  const hasResourceChecker = typeof isResourceFieldRestricted === "function";
  if (!hasResourceChecker && normalizedExplicit.size === 0) {
    return NEVER_RESTRICTED;
  }

  const checkSingleCandidate = (candidate: string): boolean => {
    const clean = candidate.trim();
    if (!clean) return false;
    const lower = clean.toLowerCase();
    if (normalizedExplicit.has(lower)) return true;
    if (hasResourceChecker && isResourceFieldRestricted!(clean)) return true;
    if (clean.includes(".")) {
      const segments = clean.split(".").filter(Boolean);
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (i < segments.length - 1) {
          const prefix = segments
            .slice(0, i + 1)
            .join(".")
            .toLowerCase();
          if (normalizedExplicit.has(prefix)) return true;
          if (hasResourceChecker && isResourceFieldRestricted!(prefix)) return true;
        }
        if (hasResourceChecker && isResourceFieldRestricted!(seg)) return true;
      }
    }
    return false;
  };

  return (fieldName: unknown): boolean => {
    if (typeof fieldName !== "string") return false;
    if (checkSingleCandidate(fieldName)) return true;
    const decoded = decodeCustomFieldName(fieldName);
    if (decoded && checkSingleCandidate(decoded)) return true;
    return false;
  };
}

const NEVER_RESTRICTED = () => false;

/**
 * Returns `true` if a DataGrid column references an unauthorized/restricted FLS field
 * via `col.key`, `decodeCustomFieldName(col.key)`, or `col.fieldKey`.
 */
export function isDataGridColumnRestricted<TItem>(
  col: Pick<DataGridColumn<TItem>, "key" | "fieldKey">,
  isRestricted: (fieldName: unknown) => boolean,
): boolean {
  if (isRestricted(col.key)) return true;
  if (col.fieldKey && isRestricted(col.fieldKey)) return true;
  const decoded = decodeCustomFieldName(col.key);
  if (decoded && isRestricted(decoded)) return true;
  return false;
}

/**
 * Strips any FLS-restricted columns before table headers, cells, mobile cards,
 * column pickers, sort/group menus, or client-side search/export can inspect them.
 */
export function filterAuthorizedDataGridColumns<TItem>(
  columns: ReadonlyArray<DataGridColumn<TItem>>,
  isRestricted: (fieldName: unknown) => boolean,
): DataGridColumn<TItem>[] {
  if (isRestricted === NEVER_RESTRICTED) {
    return [...columns];
  }
  return columns.filter((col) => !isDataGridColumnRestricted(col, isRestricted));
}

/**
 * Strips FLS-restricted fields from `DataGridFilterBuilder` field options.
 */
export function filterAuthorizedFilterFields(
  fields: ReadonlyArray<DataGridFilterField> | undefined,
  isRestricted: (fieldName: unknown) => boolean,
): DataGridFilterField[] {
  if (!fields || fields.length === 0) return [];
  return fields.filter((field) => !isRestricted(field.key));
}

/**
 * Strips FLS-restricted chips from active filter chip bars so restricted field labels/values never leak.
 */
export function filterAuthorizedFilterChips(
  chips: ReadonlyArray<DataGridFilterChip> | undefined,
  isRestricted: (fieldName: unknown) => boolean,
): DataGridFilterChip[] {
  if (!chips || chips.length === 0) return [];
  return chips.filter((chip) => !chip.fieldKey || !isRestricted(chip.fieldKey));
}

/**
 * Removes any predicate targeting a stale or FLS-restricted field from a `DataGridFilterGroup`.
 */
export function sanitizeFilterGroupForFls(
  group: DataGridFilterGroup | undefined,
  allowedFieldKeys: ReadonlySet<string> | null,
  isRestricted: (fieldName: unknown) => boolean,
): DataGridFilterGroup {
  if (!group || !Array.isArray(group.rules)) {
    return { logic: "AND", rules: [] };
  }
  const logic = group.logic === "OR" ? "OR" : "AND";
  const normalizedAllowed = allowedFieldKeys
    ? new Set(Array.from(allowedFieldKeys, (k) => k.toLowerCase()))
    : null;

  let droppedOrBranch = false;
  const rules = group.rules.filter((rule) => {
    const allowed =
      Boolean(rule && typeof rule.fieldKey === "string" && rule.fieldKey.trim()) &&
      !isRestricted(rule.fieldKey) &&
      (!normalizedAllowed || normalizedAllowed.has(rule.fieldKey.toLowerCase()));
    if (!allowed && logic === "OR") {
      droppedOrBranch = true;
    }
    return allowed;
  });

  if (droppedOrBranch) {
    // Fail closed when any OR branch is stripped so callers never distort the predicate
    // or interpret `{ logic: "OR", rules: [] }` as match-all.
    return { logic: "AND", rules: [], hasBlockedOrBranch: true };
  }

  return { logic, rules };
}

/**
 * Client-side search predicate strictly bounded to authorized, non-restricted columns.
 * Fixes the `Object.values(item)` leak where searching a secret value on a restricted
 * property could reveal matching rows (`IMPLEMENTATION_CONTRACT.md` §3 Search).
 */
export function filterRowsByAuthorizedColumns<TItem extends Record<string, unknown>>(
  rows: ReadonlyArray<TItem>,
  query: string,
  authorizedColumns: ReadonlyArray<DataGridColumn<TItem>>,
  isRestricted: (fieldName: unknown) => boolean = NEVER_RESTRICTED,
): TItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...rows];

  const searchableCols = authorizedColumns.filter(
    (col) => !isDataGridColumnRestricted(col, isRestricted),
  );
  if (searchableCols.length === 0) return [];

  return rows.filter((item) =>
    searchableCols.some((col) => {
      const raw = col.exportAccessor ? col.exportAccessor(item) : item?.[col.key];
      if (raw === null || raw === undefined || typeof raw === "object") return false;
      return String(raw).toLowerCase().includes(normalized);
    }),
  );
}

/**
 * Binding Amendment A guard: row ellipsis menus and bulk action bars are strictly
 * reserved for record/domain actions — never record presentation-mode selectors
 * (`side-sheet`, `split-view`, `dialog`, `Presentation mode`), which belong exclusively
 * in personal workstation / view display preferences (`RecordDisplayPreferencesPanel`).
 */
export function isPresentationModeMenuAction(action: {
  id?: string;
  key?: string;
  label?: string;
  isPresentationMode?: boolean;
}): boolean {
  if (action.isPresentationMode === true) return true;
  const actionKey = action.id ?? action.key ?? "";
  if (actionKey && PRESENTATION_MODE_ACTION_ID_RE.test(actionKey.trim())) return true;
  if (typeof action.label === "string" && PRESENTATION_MODE_LABEL_RE.test(action.label.trim())) {
    return true;
  }
  return false;
}

function sanitizeTsvCell(value: unknown): string {
  const formulaSafe = neutralizeCsvFormulaValue(value);
  return formulaSafe.replace(/[\t\r\n]+/g, " ");
}

export interface AuthorizedDataGridExportResult {
  /** Authorized, visible, exportable column keys included in the export. */
  exportedColumnKeys: string[];
  /** Human-readable headers corresponding to `exportedColumnKeys`. */
  headers: string[];
  /** Raw matrix of authorized cell values prior to CSV/TSV serialization. */
  rows: unknown[][];
  /** Formula-neutralized RFC-4180 CSV Blob with UTF-8 BOM. */
  csvBlob: Blob;
  /** Tab-separated formula-neutralized text safe for spreadsheet clipboard paste. */
  tsvText: string;
}

/**
 * Builds an FLS-enforced client-side CSV & TSV clipboard payload:
 * 1. Unconditionally strips any FLS-restricted column (`col.key`, `__cf__`, `col.fieldKey`)
 *    and any column declaring `exportable === false` — even if `includeHiddenColumns` is true.
 * 2. Strips user-hidden columns (`effectiveVisibility[col.key] === false`) by default.
 * 3. Scopes exported rows to `selectedIds` (when non-empty and `allMatching` is not active),
 *    or excludes `excludedIds` when `selectAllMatching` is active.
 * 4. Neutralizes every header and cell against OWASP CWE-1236 spreadsheet formula injection.
 */
export function buildAuthorizedDataGridExport<TItem extends Record<string, any>>(params: {
  rows: ReadonlyArray<TItem>;
  columns: ReadonlyArray<DataGridColumn<TItem>>;
  isRestricted?: (fieldName: unknown) => boolean;
  effectiveVisibility?: Record<string, boolean>;
  includeHiddenColumns?: boolean;
  selectedIds?: ReadonlyArray<string>;
  selectAllMatching?: boolean;
  excludedIds?: ReadonlyArray<string>;
  /** Resolved selection IDs aligned 1:1 with `rows` (preserves original index IDs for sorted rows without `id`). */
  rowIds?: ReadonlyArray<string>;
}): AuthorizedDataGridExportResult {
  const {
    rows,
    columns,
    isRestricted = NEVER_RESTRICTED,
    effectiveVisibility,
    includeHiddenColumns = false,
    selectedIds,
    selectAllMatching = false,
    excludedIds,
    rowIds,
  } = params;

  const exportColumns = columns.filter((col) => {
    if (col.exportable === false) return false;
    if (isDataGridColumnRestricted(col, isRestricted)) return false;
    if (!includeHiddenColumns && effectiveVisibility && effectiveVisibility[col.key] === false) {
      return false;
    }
    return true;
  });

  const selectedSet =
    !selectAllMatching && selectedIds && selectedIds.length > 0
      ? new Set(selectedIds.map(String))
      : null;
  const excludedSet =
    selectAllMatching && excludedIds && excludedIds.length > 0
      ? new Set(excludedIds.map(String))
      : null;

  const scopedRows = rows.filter((row, index) => {
    const rowId =
      rowIds && index < rowIds.length ? String(rowIds[index]) : String(row?.id ?? index);
    if (selectedSet) return selectedSet.has(rowId);
    if (excludedSet) return !excludedSet.has(rowId);
    return true;
  });

  const exportedColumnKeys = exportColumns.map((col) => col.key);
  const headers = exportColumns.map((col) => col.label);
  const matrix = scopedRows.map((row) =>
    exportColumns.map((col) => {
      if (col.exportAccessor) {
        return col.exportAccessor(row);
      }
      return row?.[col.key];
    }),
  );

  const csvBlob = buildCsvBlobWithBom(headers, matrix);
  const tsvHeader = headers.map((h) => sanitizeTsvCell(h)).join("\t");
  const tsvLines = matrix.map((line) => line.map((cell) => sanitizeTsvCell(cell)).join("\t"));
  const tsvText = [tsvHeader, ...tsvLines].join("\n");

  return {
    exportedColumnKeys,
    headers,
    rows: matrix,
    csvBlob,
    tsvText,
  };
}

/** Canonical operators available for each `DataGridFilterFieldType`. */
export function getOperatorsForFilterFieldType(
  type: DataGridFilterField["type"] = "text",
): DataGridFilterOperator[] {
  switch (type) {
    case "number":
    case "date":
      return ["eq", "neq", "gt", "gte", "lt", "lte", "isEmpty", "isNotEmpty"];
    case "enum":
    case "boolean":
      return ["eq", "neq", "isEmpty", "isNotEmpty"];
    default:
      return ["contains", "eq", "neq", "startsWith", "isEmpty", "isNotEmpty"];
  }
}

/** Whether a `DataGridFilterOperator` requires no comparison value operand. */
export function isValuelessFilterOperator(operator: DataGridFilterOperator): boolean {
  return operator === "isEmpty" || operator === "isNotEmpty";
}
