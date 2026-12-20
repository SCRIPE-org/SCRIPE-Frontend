import type { KeyboardEvent, MouseEvent, SyntheticEvent } from "react";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { isInteractiveEventTarget } from "./dataGridUtils";
import type { TanStackCrudTableProps } from "./types";

type Activation<T> = Pick<TanStackCrudTableProps<T>, "onRowClick" | "getRowHref"> & {
  onNavigateRow?: (href: string, openInNewTab: boolean) => void;
};

function handled(event: SyntheticEvent<HTMLElement>) {
  const { target, currentTarget } = event;
  if (event.defaultPrevented || isInteractiveEventTarget(target, currentTarget)) return true;
  // A portalled child bubbles through React even when it is outside the row.
  if (!(target instanceof Element) || !currentTarget.contains(target)) return true;
  return Boolean(
    target.closest(
      '[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"],[role="searchbox"]',
    ),
  );
}

export function getRowInteraction<T>(
  rowItem: T,
  { onRowClick, getRowHref, onNavigateRow }: Activation<T>,
) {
  const rawHref = getRowHref?.(rowItem);
  const safeHref = rawHref ? sanitizeHttpUrl(rawHref, { allowRelative: true }) : null;
  const isClickable = Boolean(onRowClick || safeHref);
  function activate(newTab: boolean) {
    if (newTab && safeHref) onNavigateRow?.(safeHref, true);
    else if (onRowClick) onRowClick(rowItem);
    else if (safeHref) onNavigateRow?.(safeHref, false);
  }
  const handlers = isClickable
    ? {
        onClick: (e: MouseEvent<HTMLElement>) => {
          if (!handled(e)) activate(e.ctrlKey || e.metaKey);
        },
        onAuxClick: safeHref
          ? (e: MouseEvent<HTMLElement>) => {
              if (e.button !== 1 || handled(e)) return;
              e.preventDefault();
              activate(true);
            }
          : undefined,
        onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
          if ((e.key !== "Enter" && e.key !== " ") || e.nativeEvent.isComposing || handled(e))
            return;
          e.preventDefault();
          activate(e.ctrlKey || e.metaKey);
        },
      }
    : {};
  return { safeHref, isClickable, handlers };
}
