import { useState, useEffect, type ReactNode, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { useCrudI18n } from "../hooks/useCrudI18n";

interface SearchOptions {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
}

// Keep the pending query in the workspace when switching between layouts.
export function useCrudToolbarSearch(
  search: SearchOptions | undefined,
  isIntegratedEnabled: boolean,
  integratedDebounceMs = 300,
) {
  const source = search?.value ?? "";
  const onChange = search?.onChange;
  const enabled = isIntegratedEnabled && Boolean(search);
  const [query, setQuery] = useState({ source, draft: source, emitted: source });
  const { draft, emitted } = query;
  // Reset pending input on external changes or access loss. A canceled timer
  // alone would replay the previous text when the toolbar becomes available.
  if (source !== query.source || (!enabled && (draft !== source || emitted !== source))) {
    setQuery({ source, draft: source, emitted: source });
  }
  useEffect(() => {
    if (!enabled || !onChange || integratedDebounceMs <= 0 || draft === emitted) return;
    const timer = setTimeout(() => {
      setQuery({ source, draft, emitted: draft });
      onChange(draft);
    }, integratedDebounceMs);
    return () => clearTimeout(timer);
  }, [enabled, onChange, source, draft, emitted, integratedDebounceMs]);

  if (!enabled || !search) return undefined;
  function change(next: string, immediate = false) {
    const send = immediate || integratedDebounceMs === 0;
    setQuery({ source, draft: next, emitted: send ? next : emitted });
    if (send) onChange?.(next);
  }
  return { value: draft, placeholder: search.placeholder, change, clear: () => change("", true) };
}

interface ToolbarProps {
  search: ReturnType<typeof useCrudToolbarSearch>;
  activeSearchInputRef: RefObject<HTMLInputElement | null>;
  savedViewSelectorNode: ReactNode;
  content: ReactNode;
  exchange: ReactNode;
  switcher: ReactNode;
}

export function CrudWorkspaceToolbar({
  search,
  activeSearchInputRef,
  savedViewSelectorNode,
  content,
  exchange,
  switcher,
}: ToolbarProps) {
  const { t } = useCrudI18n();
  if (!search && !savedViewSelectorNode && !content && !exchange && !switcher) return null;
  return (
    <div
      role="toolbar"
      aria-label={t("crud.toolbar.ariaLabel", { defaultValue: "Workspace toolbar" })}
      data-testid="crud-integrated-toolbar"
      className="flex flex-col gap-2 rounded-nx-lg border border-nx-line bg-nx-surface p-2 sm:min-h-[44px] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-3 sm:py-1.5"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {savedViewSelectorNode}
        {search && (
          <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[180px] sm:max-w-xs">
            <Search
              className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-nx-ink-3"
              aria-hidden="true"
            />
            <Input
              ref={activeSearchInputRef}
              value={search.value}
              onChange={(e) => search.change(e.target.value)}
              placeholder={
                search.placeholder ??
                t("crud.toolbar.searchPlaceholder", { defaultValue: "Search..." })
              }
              aria-label={
                search.placeholder ??
                t("crud.toolbar.searchPlaceholder", { defaultValue: "Search..." })
              }
              className="h-8 ps-8 pe-7 text-xs md:text-xs"
            />
            {search.value && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={search.clear}
                aria-label={t("common.clear", { defaultValue: "Clear" })}
                className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-nx-sm p-0 text-nx-ink-3 hover:bg-transparent hover:text-nx-ink active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus"
              >
                <X className="size-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
        {content && <div className="flex min-w-0 flex-wrap items-center gap-1.5">{content}</div>}
      </div>

      {(exchange || switcher) && (
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:ms-auto sm:justify-end">
          {exchange}
          {switcher}
        </div>
      )}
    </div>
  );
}
