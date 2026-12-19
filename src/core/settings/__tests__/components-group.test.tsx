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
    const setButtonStyle = vi.fn();
    const fallback = createFallbackSettings();
    const value: SettingsContextType = {
      ...fallback,
      setTableStyle,
      setButtonStyle,
    };

    const result = render(
      <WorkspaceI18nProvider initialLanguage={language}>
        <SettingsContext.Provider value={value}>
          <ComponentsGroup />
        </SettingsContext.Provider>
      </WorkspaceI18nProvider>,
    );

    return { ...result, setTableStyle, setButtonStyle };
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

  it("renders Input Style options in a 2-column grid so Underlined and Sample input render unclipped", () => {
    renderWithProviders("en");

    const inputStyleGroup = screen.getByRole("radiogroup", { name: "Input Style" });
    expect(inputStyleGroup.className).toContain("grid-cols-2");
    expect(inputStyleGroup.className).toContain("lg:grid-cols-2");
    expect(inputStyleGroup.className).not.toContain("lg:grid-cols-4");

    for (const label of ["Default", "Rounded", "Underlined", "Filled"]) {
      expect(within(inputStyleGroup).getByRole("radio", { name: label })).toBeInTheDocument();
      expect(within(inputStyleGroup).getByText(label)).toBeInTheDocument();
    }
    expect(within(inputStyleGroup).getAllByPlaceholderText("Sample input field...")).toHaveLength(
      4,
    );
  });

  it("resolves Arabic compact TableStyle translations without missing keys", () => {
    renderWithProviders("ar");

    const tableStyleGroup = screen.getByRole("radiogroup", { name: "أنماط الجداول" });
    const compactOption = within(tableStyleGroup).getByRole("radio", { name: "مدمج" });
    expect(compactOption).toBeInTheDocument();
    expect(compactOption.textContent).not.toContain("settings.tableStyle.options.compact");
  });

  it("renders Button Style options in a 2-column grid so labels do not clip in narrow settings columns", () => {
    renderWithProviders("en");

    const buttonStyleGroup = screen.getByRole("radiogroup", { name: "Button Style" });
    expect(buttonStyleGroup.className).toContain("grid-cols-2");
    expect(buttonStyleGroup.className).toContain("lg:grid-cols-2");
    expect(buttonStyleGroup.className).not.toContain("lg:grid-cols-4");

    for (const label of [
      "Default",
      "Small Round",
      "Medium Round",
      "Large Round",
      "Extra Round",
      "Super Round",
      "Full Round",
      "Sharp",
    ]) {
      expect(within(buttonStyleGroup).getByRole("radio", { name: label })).toBeInTheDocument();
      expect(within(buttonStyleGroup).getByText(label)).toBeInTheDocument();
    }
  });
});
