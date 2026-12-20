import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { useForm } from "react-hook-form";
import { I18nProvider } from "@core/providers/i18n-provider";
import { SearchInput } from "../search-input";
import { FilterBar, ActiveFilterChip } from "../filter-bar";
import { CreatableCombobox } from "../creatable-combobox";
import { Form, FormField, FormItem, FormLabel } from "../form";
import { GenericSelect } from "@core/crud/components/generic-select";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    inputStyle: "default",
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

function FormWrappedGenericSelect() {
  const form = useForm({ defaultValues: { role: "" } });
  return (
    <I18nProvider initialLanguage="en">
      <Form {...form}>
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assigned Role</FormLabel>
              <GenericSelect
                options={[
                  { value: "admin", label: "Admin" },
                  { value: "coach", label: "Coach" },
                ]}
                value={field.value}
                onValueChange={field.onChange}
              />
            </FormItem>
          )}
        />
      </Form>
    </I18nProvider>
  );
}

describe("Slice 5 SearchInput, FilterBar, CreatableCombobox, and GenericSelect contracts", () => {
  it("renders SearchInput with RTL-safe clear control, 44px touch floor, and loading state", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <SearchInput value="Ahly" onValueChange={onValueChange} />
      </I18nProvider>,
    );

    const input = screen.getByRole("searchbox");
    expect(input.className).toContain("ps-9");
    expect(input.className).toContain("max-[1180px]:pe-12");
    expect(input.className).toContain("[@media(pointer:coarse)]:pe-12");
    const clearBtn = screen.getByRole("button", { name: /clear/i });
    expect(clearBtn.className).toContain("max-[1180px]:min-h-11");
    fireEvent.click(clearBtn);
    expect(onValueChange).toHaveBeenCalledWith("");

    rerender(
      <I18nProvider initialLanguage="en">
        <SearchInput value="Ahly" loading onValueChange={onValueChange} />
      </I18nProvider>,
    );

    expect(screen.getByRole("searchbox")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();
  });

  it("renders layout-only FilterBar and dismissible ActiveFilterChip", () => {
    const onRemove = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <FilterBar
          search={<SearchInput value="" onValueChange={vi.fn()} />}
          actions={<button type="button">Reset</button>}
          chips={<ActiveFilterChip label="Status" value="Active" onRemove={onRemove} />}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("searchbox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /remove filter/i }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("supports CreatableCombobox onValueChange, loading, and invalid props", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <CreatableCombobox
          options={["Maadi", "Zamalek"]}
          value="Maadi"
          onValueChange={onValueChange}
          invalid
        />
      </I18nProvider>,
    );

    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveAttribute("aria-invalid", "true");
    expect(combobox.className).toContain("aria-[invalid=true]:border-nx-danger");
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(onValueChange).toHaveBeenCalledWith("");

    rerender(
      <I18nProvider initialLanguage="en">
        <CreatableCombobox options={["Maadi"]} value="Maadi" loading />
      </I18nProvider>,
    );

    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-busy", "true");
  });

  it("automatically wires GenericSelect aria-labelledby inside FormItem with FormLabel", () => {
    render(<FormWrappedGenericSelect />);
    expect(screen.getByRole("combobox", { name: "Assigned Role" })).toBeInTheDocument();
  });

  it("clears via onChange when controlled without onValueChange, hides clear when readOnly, and refreshes cached option labels", () => {
    let capturedValue = "";
    const onChange = vi.fn((event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      event.stopPropagation();
      event.persist();
      expect(typeof event.isDefaultPrevented).toBe("function");
      expect(typeof event.isPropagationStopped).toBe("function");
      expect(event.currentTarget).toBeInstanceOf(HTMLInputElement);
      event.currentTarget.focus();
      capturedValue = event.target.value;
    });
    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <SearchInput value="Cairo" onChange={onChange} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(capturedValue).toBe("");

    rerender(
      <I18nProvider initialLanguage="en">
        <SearchInput value="Cairo" readOnly onChange={onChange} />
      </I18nProvider>,
    );
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();

    const { rerender: rerenderSelect } = render(
      <I18nProvider initialLanguage="en">
        <GenericSelect
          aria-label="Timezone"
          value="UTC"
          options={[{ value: "UTC", label: "UTC (GMT+0)" }]}
          onValueChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Timezone" })).toHaveTextContent("UTC (GMT+0)");

    rerenderSelect(
      <I18nProvider initialLanguage="en">
        <GenericSelect
          aria-label="Timezone"
          value="UTC"
          options={[{ value: "UTC", label: "UTC" }]}
          onValueChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Timezone" })).toHaveTextContent(/^UTC$/);
  });
});
