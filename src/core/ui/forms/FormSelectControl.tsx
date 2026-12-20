import GenericSelect from "@core/crud/components/generic-select";
import { GroupedCombobox } from "@core/ui/grouped-combobox";
import type { FormControlProps } from "./form-control-props";
export function FormSelectControl({
  field,
  value,
  onChange,
  invalid,
  describedBy,
  inert,
  required,
  inputHeight,
}: FormControlProps) {
  if (field.type === "select")
    return (
      <GenericSelect
        id={field.name}
        // Task 7b a11y fix (Wave 2 Step 2.2, T1): the trigger is a
        // role="combobox" div, not a labelable HTML element, so
        // the <Label htmlFor> above computes NO accessible name
        // for it. Same `label ?? name` fallback as
        // renderCustomFieldControl.tsx's Select branch.
        aria-label={field.label ?? field.name}
        invalid={invalid}
        required={required}
        describedBy={describedBy}
        // `loading` reached only the searchable branch, so a plain
        // select waiting on its options rendered as an empty list
        // rather than as loading.
        loading={field.loading}
        type="single"
        options={
          field.options?.map((opt) => ({
            value: opt.value,
            label: opt.label,
            disabled: opt.disabled,
          })) || []
        }
        value={value ?? ""}
        onValueChange={(value: string | string[]) =>
          onChange(typeof value === "string" ? value : value[0])
        }
        placeholder={field.placeholder}
        disabled={inert}
        className={inputHeight}
      />
    );
  if (field.type === "grouped-select")
    return (
      <GroupedCombobox
        id={field.name}
        aria-label={field.label ?? field.name}
        invalid={invalid}
        describedBy={describedBy}
        loading={field.loading}
        options={
          field.options?.map((opt) => ({
            value: opt.value,
            label: opt.label,
            disabled: opt.disabled,
            groupKey: opt.groupKey ?? "default",
            groupLabel: opt.groupLabel ?? "",
            displayPrefix: opt.displayPrefix,
            pathSegments: opt.pathSegments,
            route: opt.route,
            isUnavailable: opt.isUnavailable,
          })) || []
        }
        value={value ?? ""}
        onValueChange={(value) => onChange(value)}
        placeholder={field.placeholder}
        searchPlaceholder={field.searchPlaceholder}
        emptyText={field.noResultsText}
        disabled={inert}
        className={inputHeight}
      />
    );
  if (field.type === "searchable-select" || field.type === "server-select")
    return (
      <GenericSelect
        id={field.name}
        aria-label={field.label ?? field.name}
        invalid={invalid}
        required={required}
        describedBy={describedBy}
        type="searchable"
        options={
          field.options?.map((opt) => ({
            value: opt.value,
            label: opt.label,
            disabled: opt.disabled,
          })) || []
        }
        value={value ?? ""}
        onValueChange={(value: string | string[]) =>
          onChange(typeof value === "string" ? value : value[0])
        }
        placeholder={field.placeholder}
        searchPlaceholder={field.searchPlaceholder}
        searchType={field.searchType || "client"}
        onServerSearch={
          field.onServerSearch
            ? async (query: string) => {
                const results = await field.onServerSearch!(query);
                return results.map((r) => ({
                  value: r.value,
                  label: r.label,
                }));
              }
            : undefined
        }
        searchEndpoint={field.searchEndpoint}
        debounceMs={field.debounceMs}
        loading={field.loading}
        noResultsText={field.noResultsText}
        searchingText={field.searchingText}
        disabled={inert}
        className={inputHeight}
        // Stable key to avoid remounting (which closes dropdown) on each selection
        key={`searchable-select-${field.name}`}
      />
    );
  if (field.type === "multi-select")
    return (
      <GenericSelect
        id={field.name}
        aria-label={field.label ?? field.name}
        invalid={invalid}
        required={required}
        describedBy={describedBy}
        loading={field.loading}
        type="multi"
        options={
          field.options?.map((opt) => ({
            value: opt.value,
            label: opt.label,
            uniqueKey: opt.uniqueKey,
          })) || []
        }
        value={value || []}
        onValueChange={(value: string | string[]) => onChange(value)}
        placeholder={field.placeholder}
        searchPlaceholder={field.searchPlaceholder}
        searchType={field.searchType}
        onServerSearch={
          field.onServerSearch
            ? async (query: string) => {
                const results = await field.onServerSearch!(query);
                return results.map((r) => ({
                  value: r.value,
                  label: r.label,
                  uniqueKey: r.uniqueKey,
                }));
              }
            : undefined
        }
        searchEndpoint={field.searchEndpoint}
        debounceMs={field.debounceMs}
        allowClear={field.allowClear}
        noResultsText={field.noResultsText}
        searchingText={field.searchingText}
        maxSelectedDisplay={3}
        disabled={inert}
        className={inputHeight}
        // Stable key to avoid remounting (which closes dropdown) on each selection
        key={`multi-select-${field.name}`}
      />
    );
  return (
    <GenericSelect
      id={field.name}
      aria-label={field.label ?? field.name}
      invalid={invalid}
      required={required}
      describedBy={describedBy}
      loading={field.loading}
      type="tree"
      treeData={field.treeData || []}
      value={value ?? ""}
      onValueChange={(value: string | string[]) =>
        onChange(typeof value === "string" ? value : value[0])
      }
      placeholder={field.placeholder}
      searchPlaceholder={field.searchPlaceholder}
      disabled={inert}
      className={inputHeight}
    />
  );
}
