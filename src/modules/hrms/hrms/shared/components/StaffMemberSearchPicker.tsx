"use client";

import React, { useEffect, useState } from "react";
import GenericSelect, { type GenericSelectOption } from "@core/crud/components/generic-select";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useI18n } from "@core/providers/i18n-provider";
import {
  formatStaffOptionLabel,
  searchShiftTemplateFieldOptions,
  searchStaffLookupItems,
  searchWorkScheduleFieldOptions,
} from "./staffLookupOptions";

interface BasePickerProps {
  id?: string;
  disabled?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  "aria-label"?: string;
  activeOnly?: boolean;
}

interface SingleStaffPickerProps extends BasePickerProps {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
}

interface MultiStaffPickerProps extends BasePickerProps {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
}

export type StaffMemberSearchPickerProps = SingleStaffPickerProps | MultiStaffPickerProps;

/**
 * Shared searchable employee picker for HRMS modals and forms.
 * Resolves employees by name or employee code via the authorized staff repository
 * and preserves encrypted internal IDs without exposing raw UUID inputs.
 */
export function StaffMemberSearchPicker(props: StaffMemberSearchPickerProps) {
  const {
    id,
    disabled,
    placeholder,
    searchPlaceholder,
    className,
    activeOnly = false,
  } = props;
  const tenantId = useCurrentTenantId();
  const { language } = useI18n();
  const isAr = language === "ar";
  const [options, setOptions] = useState<GenericSelectOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await searchStaffLookupItems("", { activeOnly, pageSize: 50 });
        if (!active) return;
        setOptions(
          items.map((item) => ({
            value: item.id,
            label: formatStaffOptionLabel(item),
            uniqueKey: item.employeeCode || item.id,
          })),
        );
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load employees");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitial();
    return () => {
      active = false;
    };
  }, [tenantId, activeOnly]);

  const handleServerSearch = async (query: string): Promise<GenericSelectOption[]> => {
    const items = await searchStaffLookupItems(query, { activeOnly, pageSize: 50 });
    return items.map((item) => ({
      value: item.id,
      label: formatStaffOptionLabel(item),
      uniqueKey: item.employeeCode || item.id,
    }));
  };

  const resolvedPlaceholder =
    placeholder ?? (isAr ? "اختر موظفًا..." : "Select employee...");
  const resolvedSearchPlaceholder =
    searchPlaceholder ??
    (isAr ? "ابحث بالاسم أو كود الموظف..." : "Search by name or employee code...");
  const noResultsText = isAr ? "لم يتم العثور على موظفين" : "No employees found";
  const searchingText = isAr ? "جارٍ البحث..." : "Searching...";

  if (props.multiple) {
    return (
      <GenericSelect
        id={id}
        type="multi"
        options={options}
        value={props.value}
        onValueChange={(next: string[]) => props.onChange(next)}
        searchType="server"
        onServerSearch={handleServerSearch}
        debounceMs={250}
        loading={loading}
        error={error}
        disabled={disabled}
        allowClear
        maxSelectedDisplay={2}
        placeholder={resolvedPlaceholder}
        searchPlaceholder={resolvedSearchPlaceholder}
        noResultsText={noResultsText}
        searchingText={searchingText}
        aria-label={props["aria-label"] ?? resolvedPlaceholder}
        className={className}
      />
    );
  }

  return (
    <GenericSelect
      id={id}
      type="searchable"
      options={options}
      value={props.value}
      onValueChange={(next: string) => props.onChange(next)}
      searchType="server"
      onServerSearch={handleServerSearch}
      debounceMs={250}
      loading={loading}
      error={error}
      disabled={disabled}
      allowClear
      placeholder={resolvedPlaceholder}
      searchPlaceholder={resolvedSearchPlaceholder}
      noResultsText={noResultsText}
      searchingText={searchingText}
      aria-label={props["aria-label"] ?? resolvedPlaceholder}
      className={className}
    />
  );
}

/**
 * Shared searchable picker for active Work Schedules (name + code + days/hours).
 */
export function WorkScheduleSearchPicker({
  id,
  value,
  onChange,
  disabled,
  placeholder,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  "aria-label"?: string;
}) {
  const tenantId = useCurrentTenantId();
  const { language } = useI18n();
  const isAr = language === "ar";
  const [options, setOptions] = useState<GenericSelectOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void searchWorkScheduleFieldOptions("")
      .then((opts) => {
        if (active) setOptions(opts.map((o) => ({ value: o.value, label: o.label })));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tenantId]);

  return (
    <GenericSelect
      id={id}
      type="searchable"
      options={options}
      value={value}
      onValueChange={(next: string) => onChange(next)}
      searchType="server"
      onServerSearch={async (q) =>
        (await searchWorkScheduleFieldOptions(q)).map((o) => ({ value: o.value, label: o.label }))
      }
      debounceMs={250}
      loading={loading}
      disabled={disabled}
      allowClear
      placeholder={placeholder ?? (isAr ? "اختر جدول عمل..." : "Select work schedule...")}
      searchPlaceholder={isAr ? "ابحث باسم أو كود الجدول..." : "Search schedule name or code..."}
      noResultsText={isAr ? "لا توجد جداول عمل" : "No work schedules found"}
      aria-label={ariaLabel ?? (isAr ? "جدول العمل" : "Work schedule")}
    />
  );
}

/**
 * Shared searchable picker for active Shift Templates (name + code + hours).
 */
export function ShiftTemplateSearchPicker({
  id,
  value,
  onChange,
  disabled,
  placeholder,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  "aria-label"?: string;
}) {
  const tenantId = useCurrentTenantId();
  const { language } = useI18n();
  const isAr = language === "ar";
  const [options, setOptions] = useState<GenericSelectOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void searchShiftTemplateFieldOptions("")
      .then((opts) => {
        if (active) setOptions(opts.map((o) => ({ value: o.value, label: o.label })));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tenantId]);

  return (
    <GenericSelect
      id={id}
      type="searchable"
      options={options}
      value={value}
      onValueChange={(next: string) => onChange(next)}
      searchType="server"
      onServerSearch={async (q) =>
        (await searchShiftTemplateFieldOptions(q)).map((o) => ({ value: o.value, label: o.label }))
      }
      debounceMs={250}
      loading={loading}
      disabled={disabled}
      allowClear
      placeholder={placeholder ?? (isAr ? "اختر قالب وردية..." : "Select shift template...")}
      searchPlaceholder={isAr ? "ابحث باسم أو كود الوردية..." : "Search shift name or code..."}
      noResultsText={isAr ? "لا توجد ورديات" : "No shift templates found"}
      aria-label={ariaLabel ?? (isAr ? "قالب الوردية" : "Shift template")}
    />
  );
}

/**
 * Lightweight hook returning a tenant-scoped `id -> "[EMP-000001] Name"` lookup map
 * plus preloaded `FieldOption[]` for `GenericCrudView` server-select fields.
 */
export function useStaffDirectoryLookup(options?: { activeOnly?: boolean }) {
  const activeOnly = options?.activeOnly ?? false;
  const tenantId = useCurrentTenantId();
  const [staffOptions, setStaffOptions] = useState<
    Array<{ value: string; label: string; uniqueKey?: string }>
  >([]);
  const [staffLabelById, setStaffLabelById] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    void searchStaffLookupItems("", { activeOnly, pageSize: 100 })
      .then((items) => {
        if (!active) return;
        const map: Record<string, string> = {};
        const opts = items.map((item) => {
          const label = formatStaffOptionLabel(item);
          map[item.id] = label;
          return {
            value: item.id,
            label,
            uniqueKey: item.employeeCode || item.id,
          };
        });
        setStaffLabelById(map);
        setStaffOptions(opts);
      })
      .catch(() => {
        // Keep empty lookup map when caller lacks directory read permission
      });
    return () => {
      active = false;
    };
  }, [tenantId, activeOnly]);

  const formatStaffLabel = (staffId: string): string => staffLabelById[staffId] || staffId;

  return { staffOptions, staffLabelById, formatStaffLabel };
}
