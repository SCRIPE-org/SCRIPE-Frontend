import { afterEach, describe, it, expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";
import { CrudPageHeader } from "./crud-page-header";

afterEach(cleanup);

describe.each([
  { language: "en", labels: en.common },
  { language: "ar", labels: ar.common },
] as const)("CRUD header ($language)", ({ language, labels }) => {
  it("honors create permission, selection bounds and toolbar ownership", () => {
    const bulk = { label: "Action {count}", minItems: 2, maxItems: 2, onClick: vi.fn() };
    const handleBulkAction = vi.fn();
    const onImport = vi.fn();
    const setSelectedItems = vi.fn();
    function header(selectedItems: string[], canCreate: boolean, ownsBulkBarInTable = false) {
      return (
        <I18nProvider initialLanguage={language} isolatedPreview>
          <CrudPageHeader
            title="Facilities"
            subtitle="Venue"
            config={{
              resource: "venue",
              enableBulkActions: true,
              bulkOptions: { enableCsvImport: true },
            }}
            viewModel={{ selectedItems, setSelectedItems, refresh: vi.fn() }}
            ownsBulkBarInTable={ownsBulkBarInTable}
            canCreate={canCreate}
            showAddButton={canCreate}
            permittedBulkActions={[bulk]}
            handleBulkAction={handleBulkAction}
            handleCustomAction={vi.fn()}
            handleCreateClick={vi.fn()}
            handleCsvExport={vi.fn()}
            onImport={onImport}
          >
            {null}
          </CrudPageHeader>
        </I18nProvider>
      );
    }
    const { rerender } = render(header([], false));
    expect(screen.queryByText(labels.importCsv)).toBeNull();
    expect(screen.queryByText(labels.add)).toBeNull();
    rerender(header(["a"], true));
    fireEvent.click(screen.getByText(labels.importCsv));
    expect(onImport).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Action 1" })).toBeDisabled();
    rerender(header(["a", "b"], true));
    fireEvent.click(screen.getByRole("button", { name: "Action 2" }));
    expect(handleBulkAction).toHaveBeenCalledWith(bulk, ["a", "b"]);
    fireEvent.click(screen.getByText(labels.clearSelection));
    expect(setSelectedItems).toHaveBeenCalledWith([]);
    rerender(header(["a", "b", "c"], true));
    expect(screen.getByRole("button", { name: "Action 3" })).toBeDisabled();
    rerender(header(["a", "b"], true, true));
    expect(screen.queryByText("Action 2")).toBeNull();
    expect(screen.getByText(labels.add)).toBeInTheDocument();
  });
});
