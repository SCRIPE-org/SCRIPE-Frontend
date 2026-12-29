import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiKeyScopePicker, ApiKeyScopeReview } from "../components/ApiKeyScopePicker";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    direction: "rtl",
    t: (key: string, params?: { code: string }) => (params ? key + " " + params.code : key),
  }),
}));

const options = Array.from({ length: 123 }, (_, i) => ({
  value: "reports." + (i + 1),
  label: i === 122 ? "قراءة التقارير" : "Read report " + (i + 1),
}));

describe("API key scope picker", () => {
  it("pages the catalog, searches beyond the first 100 and keeps hidden selections", () => {
    function Picker() {
      const [selected, setSelected] = useState(["reports.1"]);
      return <ApiKeyScopePicker options={options} selected={selected} onChange={setSelected} />;
    }
    render(<Picker />);
    expect(screen.queryByText("reports.123")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "table.nextPage" }));
    expect(screen.queryByText("reports.1")).toBeNull();
    const search = screen.getByRole("searchbox");
    expect(search).toHaveAttribute("id", "scopes");
    expect(fireEvent.keyDown(search, { key: "Enter" })).toBe(false);
    fireEvent.change(search, { target: { value: "التقارير" } });
    expect(screen.getByText("reports.123")).toHaveAttribute("dir", "ltr");
    fireEvent.click(screen.getByRole("checkbox", { name: /قراءة التقارير/ }));
    fireEvent.change(search, { target: { value: " REPORTS.123 " } });
    expect(screen.getByRole("checkbox")).toBeChecked();
    fireEvent.change(search, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /scopeSelected/ }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: /Read report 1/ })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: /قراءة التقارير/ }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("counts the comma at the exact 200 character boundary and never blocks removal", () => {
    const first = "a".repeat(197);
    const catalog = [first, "bc", "bcd"].map((value) => ({ value, label: value }));
    const onChange = vi.fn();
    const { rerender } = render(
      <ApiKeyScopePicker options={catalog} selected={[first]} onChange={onChange} />,
    );
    expect(screen.getByRole("checkbox", { name: "bcd" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "bc" }));
    expect(onChange).toHaveBeenCalledWith([first, "bc"]);
    rerender(<ApiKeyScopePicker options={catalog} selected={[first, "bcd"]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "bcd" }));
    expect(onChange).toHaveBeenLastCalledWith([first]);
  });

  it("retains withdrawn choices until explicitly removed and respects a locked form", () => {
    const onChange = vi.fn();
    const props = {
      options: options.slice(0, 1),
      selected: ["reports.123", "reports.1"],
      onChange,
      error: "Review permissions",
    };
    const { rerender } = render(<ApiKeyScopePicker {...props} disabled />);
    expect(screen.getByRole("searchbox")).toHaveAccessibleDescription("Review permissions");
    const remove = () => screen.getByRole("button", { name: /remove reports\.123/ });
    expect(remove()).toBeDisabled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
    rerender(<ApiKeyScopePicker {...props} />);
    fireEvent.click(remove());
    expect(onChange).toHaveBeenCalledWith(["reports.1"]);
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("supports label activation in a form and removal after the catalog becomes empty", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const form = (empty: boolean) => (
      <form onSubmit={onSubmit}>
        <ApiKeyScopePicker
          options={empty ? [] : options}
          selected={empty ? ["reports.1"] : []}
          onChange={onChange}
        />
      </form>
    );
    const { rerender } = render(form(false));
    fireEvent.click(screen.getByText("Read report 1"));
    expect(onChange).toHaveBeenCalledWith(["reports.1"]);
    rerender(form(true));
    fireEvent.click(screen.getByRole("button", { name: /remove reports\.1/ }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("reviews each selected code once, including withdrawn choices, with no write controls", () => {
    const selected = ["reports.1", "reports.2", "reports.3", "reports.4", "legacy.read"];
    render(<ApiKeyScopeReview options={options} selected={selected} />);
    expect(screen.queryByText("legacy.read")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /scopeMore/ }));
    for (const value of selected) expect(screen.getByText(value)).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /scopeLess/ }));
    expect(screen.queryByText("legacy.read")).toBeNull();
  });
});
