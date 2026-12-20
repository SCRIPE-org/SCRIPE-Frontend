import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { PermissionProvider } from "@core/providers/permission-provider";
import { I18nProvider, useI18n } from "@core/providers/i18n-provider";
import { customFieldSection } from "@core/crud/customFieldSection";
import { Button } from "@core/ui/button";
import { GenericForm, type FieldConfig } from "./generic-form";
import { groupFormFields, sectionHeading } from "./form-sections";

afterEach(cleanup);

function LanguageSwitch() {
  const { setLanguage, language } = useI18n();
  return (
    <Button type="button" onClick={() => setLanguage(language === "en" ? "ar" : "en")}>
      Switch
    </Button>
  );
}

describe("form sections", () => {
  it("groups adjacent fields, retaining flat runs and ignoring hidden column spans", () => {
    const fields: FieldConfig[] = [
      { name: "internal", type: "hidden", label: "", colSpan: 2 },
      { name: "other", type: "text", label: "Other" },
      { name: "a", type: "text", label: "A", section: "Details" },
      { name: "b", type: "text", label: "B", section: "Details", colSpan: 1 },
      { name: "c", type: "text", label: "C", section: "Other" },
      { name: "d", type: "text", label: "D", section: "Details" },
    ];
    const groups = groupFormFields(fields);
    expect(groups.map((g) => [g.section, g.gridded, g.fields.map((f) => f.name)])).toEqual([
      [undefined, false, ["internal", "other"]],
      ["Details", true, ["a", "b"]],
      ["Other", false, ["c"]],
      ["Details", false, ["d"]],
    ]);
    const translate = vi.fn((key: string) => key);
    expect(sectionHeading(groups[1], translate)).toBe("Details");
    expect(translate).not.toHaveBeenCalled();
    expect(sectionHeading({ ...groups[1], sectionLabelKey: "missing" }, translate)).toBe("Details");
  });

  it("updates custom field headings in both directions without remounting inputs", () => {
    const fields: FieldConfig[] = [
      { name: "setup", type: "text", label: "Setup", section: "Custom Fields" },
      { name: "region", type: "text", label: "Region", ...customFieldSection },
    ];
    const root = document.documentElement;
    const attrs = ["lang", "dir"].map((key) => [key, root.getAttribute(key)] as const);
    const bodyClass = document.body.getAttribute("class");
    try {
      render(
        <PermissionProvider>
          <I18nProvider initialLanguage="en" isolatedPreview>
            <LanguageSwitch />
            <GenericForm fields={fields} onSubmit={vi.fn()} onCancel={vi.fn()} />
          </I18nProvider>
        </PermissionProvider>,
      );
      expect(screen.getAllByRole("heading", { name: "Custom Fields" })).toHaveLength(1);
      const input = screen.getByLabelText("Region");
      fireEvent.change(input, { target: { value: "القاهرة" } });
      fireEvent.click(screen.getByText("Switch"));
      expect(screen.getByRole("heading", { name: "الحقول المخصصة" })).toBeInTheDocument();
      expect(screen.getByLabelText("Region")).toBe(input);
      expect(input.closest("[dir]")).toHaveAttribute("dir", "rtl");
      expect(input).toHaveValue("القاهرة");
      fireEvent.click(screen.getByText("Switch"));
      expect(screen.getByRole("heading", { name: "Custom Fields" })).toBeInTheDocument();
      expect(screen.getByLabelText("Region")).toBe(input);
      expect(input).toHaveValue("القاهرة");
    } finally {
      for (const [key, value] of attrs)
        if (value === null) root.removeAttribute(key);
        else root.setAttribute(key, value);
      if (bodyClass === null) document.body.removeAttribute("class");
      else document.body.setAttribute("class", bodyClass);
    }
  });
});
