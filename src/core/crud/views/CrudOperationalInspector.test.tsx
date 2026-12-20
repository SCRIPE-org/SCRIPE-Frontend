import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";
import { CrudOperationalInspector } from "./CrudOperationalInspector";

afterEach(cleanup);

describe.each([
  { language: "en", direction: "ltr", dictionary: en, name: "Pitch A" },
  { language: "ar", direction: "rtl", dictionary: ar, name: "ملعب أ" },
] as const)("operational inspector ($language)", ({ language, direction, dictionary, name }) => {
  it("localizes loading and empty states and opens one correctly directed detail sheet only on selection", async () => {
    const row = { id: "a", name, capacity: 0 };
    const onClear = vi.fn();
    function inspector(loading: boolean, preview: typeof row | null, selection: typeof row | null) {
      return (
        <I18nProvider initialLanguage={language} isolatedPreview>
          <CrudOperationalInspector
            columns={[
              { key: "name", label: "Name" },
              { key: "capacity", label: "Capacity", numeric: true },
            ]}
            title={name}
            loading={loading}
            isBelowLg
            desktopInspectorItem={preview}
            explicitSelectedSplitItem={selection}
            renderRowActionButtons={() => null}
            onClear={onClear}
          >
            <div data-testid="grid" />
          </CrudOperationalInspector>
        </I18nProvider>
      );
    }
    const { rerender } = render(inspector(true, null, null));
    expect(screen.getByLabelText(dictionary.common.loading)).toHaveAttribute("aria-busy", "true");
    rerender(inspector(false, null, null));
    expect(screen.getByText(dictionary.crud.split.selectRecord)).toBeInTheDocument();
    rerender(inspector(false, row, null));
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(inspector(false, row, row));
    const sheet = await screen.findByRole("dialog", { name });
    expect(sheet).toHaveAttribute("dir", direction);
    expect(within(sheet).getAllByRole("heading", { level: 3 })).toHaveLength(1);
    expect(within(sheet).getByText("0")).toHaveClass("tabular-nums");
    expect(onClear).not.toHaveBeenCalled();
  });
});
