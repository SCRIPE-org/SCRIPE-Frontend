import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WorkspaceI18nProvider } from "@core/providers/workspace-i18n-provider";
import { SettingsContext, createFallbackSettings, type SettingsContextType } from "@core/settings";
import { ComponentsGroup } from "../presentation/views/settings/groups/components-group";

describe("ComponentsGroup settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderWithProviders(language: "en" | "ar" = "en") {
    const setTableStyle = vi.fn();
    const fallback = createFallbackSettings();
    const value: SettingsContextType = {
      ...fallback,
      setTableStyle,
    };

    const result = render(
      <WorkspaceI18nProvider initialLanguage={language}>
        <SettingsContext.Provider value={value}>
          <ComponentsGroup />
        </SettingsContext.Provider>
      </WorkspaceI18nProvider>,
    );

    return { ...result, setTableStyle };
  }

  it("wires compact TableStyle cleanly without offUnion using dedicated EN locale strings and grid surface previews", () => {
    const { setTableStyle } = renderWithProviders("en");

    const tableStyleGroup = screen.getByRole("radiogroup", { name: "Table Styles" });
    expect(tableStyleGroup.className).toContain("grid-cols-1");
    expect(tableStyleGroup.className).toContain("sm:grid-cols-2");
    expect(tableStyleGroup.className).toContain("lg:grid-cols-2");
    expect(tableStyleGroup.className).not.toContain("lg:grid-cols-3");

    const radios = within(tableStyleGroup).getAllByRole("radio");
    expect(radios).toHaveLength(5);

    const compactOption = within(tableStyleGroup).getByRole("radio", { name: "Compact" });
    expect(compactOption).toBeInTheDocument();
    expect(
      within(compactOption).getByText("Tighter row padding for dense operational tables"),
    ).toBeInTheDocument();
    expect(compactOption.textContent).not.toContain("settings.tableStyle.options.compact");

    // MiniTable preview attaches both data-table-style and data-scripe-grid-surface and stays single-line
    const sampleRoot = compactOption.querySelector('[data-table-style="compact"]');
    expect(sampleRoot).toBeInTheDocument();
    expect(sampleRoot?.querySelector("[data-scripe-grid-surface]")).toBeInTheDocument();
    for (const cell of sampleRoot?.querySelectorAll("th, td") ?? []) {
      expect(cell.className).toContain("whitespace-nowrap");
    }

    fireEvent.click(compactOption);
    expect(setTableStyle).toHaveBeenCalledWith("compact");
  });

  it("resolves Arabic compact TableStyle translations without missing keys", () => {
    renderWithProviders("ar");

    const tableStyleGroup = screen.getByRole("radiogroup", { name: "أنماط الجداول" });
    const compactOption = within(tableStyleGroup).getByRole("radio", { name: "مدمج" });
    expect(compactOption).toBeInTheDocument();
    expect(compactOption.textContent).not.toContain("settings.tableStyle.options.compact");
  });

  it("omits the retired cosmetic component skin rows after settings decoupling", () => {
    renderWithProviders("en");

    for (const retiredLabel of [
      "Button Style",
      "Input Style",
      "Badge Style",
      "Avatar Style",
      "Form Style",
      "Tooltip Style",
      "Modal Style",
      "Tree Style",
      "Date Picker Style",
      "Calendar Style",
      "Loading Style",
      "Checkbox Design",
      "Radio Button Design",
      "Switch Styles",
    ]) {
      expect(screen.queryByRole("radiogroup", { name: retiredLabel })).toBeNull();
    }
  });
});
