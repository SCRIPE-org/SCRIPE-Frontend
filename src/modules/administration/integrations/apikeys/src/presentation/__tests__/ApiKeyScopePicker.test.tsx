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
  it("previews localized actions and keeps the producer resource icon through review", () => {
    const grants = [
      { value: "ops.one", label: "قراءة الحجوزات" },
      { value: "ops.two", label: "تعديل الحجوزات" },
      { value: "custom-fields.view", label: "عرض الحقول" },
    ];
    const permissions = grants.slice(0, 2).map(({ value }) => ({
      id: value,
      code: value,
      resource: "reservations",
    }));
    const props = { options: grants, permissions, selected: ["ops.one"] };
    const view = render(<ApiKeyScopePicker {...props} onChange={vi.fn()} />);
    const group = screen.getByRole("button", { name: /reservations/, expanded: true });
    expect(group).toHaveTextContent("قراءة الحجوزات · تعديل الحجوزات");
    expect(group.querySelector(".lucide-calendar-days")).toBeInTheDocument();
    expect(
      screen
        .getByRole("button", { name: /custom-fields/, expanded: true })
        .querySelector(".lucide-text-cursor-input"),
    ).toBeInTheDocument();
    view.rerender(<ApiKeyScopeReview {...props} />);
    expect(
      screen.getByText("ops.one").closest("li")?.querySelector(".lucide-calendar-days"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps the group context when paging through a large catalog", () => {
    render(
      <ApiKeyScopePicker
        options={[...options.slice(0, 8), { value: "users.read", label: "Read users" }]}
        selected={[]}
        onChange={vi.fn()}
      />,
    );
    const title = screen.getByRole("button", { name: /reports/, expanded: true });
    expect(title).toHaveTextContent("Read report 1 · Read report 2");
    fireEvent.click(screen.getByRole("button", { name: /table.nextPage.*reports/ }));
    expect(title).toHaveTextContent("Read report 1 · Read report 2");
    expect(screen.getByText("reports.8")).toBeVisible();
  });

  it("never adds unavailable individual permissions via select visible", () => {
    const onChange = vi.fn();
    const grants = [
      { value: "reports.read", label: "Read" },
      { value: "reports.export", label: "Export", disabled: true },
    ];
    render(<ApiKeyScopePicker options={grants} retained={[]} selected={[]} onChange={onChange} />);
    expect(screen.getByRole("checkbox", { name: /Export/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /selectVisible/ }));
    expect(onChange).toHaveBeenCalledWith(["reports.read"]);
  });

  it("keeps resource icons distinct and stable across selection and localized group names", () => {
    const items = [
      { value: "crm.reports.read", label: "Read", groupLabel: "التقارير" },
      { value: "bookings.view", label: "View", groupLabel: "الحجوزات" },
      { value: "extension.run", label: "Run", groupLabel: "Reports" },
    ];
    const picker = (selected: string[]) => (
      <ApiKeyScopePicker options={items} selected={selected} onChange={vi.fn()} />
    );
    const view = render(picker([]));
    function checkIcons() {
      for (const [name, icon] of [
        [/التقارير/, "chart-column"],
        [/الحجوزات/, "calendar-days"],
        [/Reports/, "layers"],
      ] as const) {
        const group = screen.getByRole("button", { name, expanded: true });
        expect(group.querySelector(".lucide-" + icon)).toHaveAttribute("aria-hidden", "true");
      }
    }
    checkIcons();
    view.rerender(picker(items.map((item) => item.value)));
    checkIcons();
  });

  it("pages the catalog, searches beyond the first 100 and keeps hidden selections", () => {
    function Picker() {
      const [selected, setSelected] = useState(["reports.1"]);
      return <ApiKeyScopePicker options={options} selected={selected} onChange={setSelected} />;
    }
    render(<Picker />);
    expect(screen.queryByText("reports.123")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /table.nextPage.*reports/i }));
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

  it("searches localized metadata and group names across languages without granting a group", () => {
    const onChange = vi.fn();
    render(
      <ApiKeyScopePicker
        options={[
          { value: "sales.invoice.read", label: "قراءة الفواتير" },
          { value: "sales.invoice.export", label: "تصدير الفواتير" },
          { value: "ops.venue.view", label: "عرض المنشأة" },
        ]}
        permissions={[
          {
            id: "1",
            code: "sales.invoice.read",
            nameEn: "Read invoice",
            nameAr: "قراءة الفواتير",
            module: "Billing",
            resource: "Invoices",
          },
          {
            id: "2",
            code: "sales.invoice.export",
            nameEn: "Export invoice",
            module: "Billing",
            resource: "Invoices",
          },
          {
            id: "3",
            code: "ops.venue.view",
            nameAr: "عرض المنشأة",
            module: "Operations",
            resource: "Venues",
          },
        ]}
        selected={["sales.invoice.export"]}
        onChange={onChange}
      />,
    );
    const search = screen.getByRole("searchbox");
    const find = (value: string) => fireEvent.change(search, { target: { value } });
    find(" invoice  BILLING read ");
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByText("sales.invoice.read")).toBeVisible();
    find("قِـراءة invoice");
    expect(screen.getByText("sales.invoice.read")).toBeVisible();
    find("READ:invoice");
    expect(screen.getByText("sales.invoice.read")).toBeVisible();
    find("");
    fireEvent.click(screen.getAllByRole("button", { name: /searchWithin/ })[0]);
    expect(screen.queryByText("ops.venue.view")).toBeNull();
    find("export");
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("collapsing a group preserves selection and does not submit", () => {
    const onChange = vi.fn();
    render(<ApiKeyScopePicker options={options} selected={["reports.1"]} onChange={onChange} />);
    const group = screen.getByRole("button", { name: /reports/i, expanded: true });
    fireEvent.click(group);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    fireEvent.click(group);
    expect(screen.getByRole("checkbox", { name: /reports\.1$/ })).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("distinguishes group paging from permission paging without submitting or losing selections", () => {
    const catalog = [
      ...options.slice(0, 7),
      ...Array.from({ length: 6 }, (_, i) => ({
        value: "resource" + i + ".read",
        label: "Read resource " + i,
      })),
    ];
    const submit = vi.fn();
    function Editor() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <form onSubmit={submit}>
          <ApiKeyScopePicker options={catalog} selected={value} onChange={setValue} />
        </form>
      );
    }
    render(<Editor />);
    const button = (name: RegExp) => screen.getByRole("button", { name });
    fireEvent.click(button(/table.nextPage.*reports/i));
    fireEvent.click(screen.getByRole("checkbox", { name: /reports\.7$/ }));
    fireEvent.click(button(/table.nextPage.*scopeGroups/));
    expect(screen.getByText("resource5.read")).toBeVisible();
    fireEvent.click(button(/table.previousPage.*scopeGroups/));
    fireEvent.click(button(/table.nextPage.*reports/i));
    expect(screen.getByRole("checkbox", { name: /reports\.7$/ })).toBeChecked();
    expect(submit).not.toHaveBeenCalled();
  });

  it("does not broaden a scoped search when a catalog refresh withdraws that group", () => {
    const other = { value: "other.read", label: "Read other" };
    const props = { selected: [], onChange: vi.fn() };
    const view = render(<ApiKeyScopePicker options={[options[0]!, other]} {...props} />);
    fireEvent.click(screen.getAllByRole("button", { name: /searchWithin/ })[0]);
    view.rerender(<ApiKeyScopePicker options={[other]} {...props} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /scopeGroups.*scopeUnavailable/ }));
    expect(screen.getByText("other.read")).toBeVisible();
    expect(props.onChange).not.toHaveBeenCalled();
  });

  it("distinguishes a filtered group from the complete grant set without changing access", () => {
    const grants = ["reports.read", "reports.export", "venues.view"];
    const onChange = vi.fn();
    render(
      <ApiKeyScopePicker
        options={grants.map((value) => ({ value, label: value }))}
        selected={grants}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: /searchWithin/ })[0]);
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "export" } });
    expect(screen.getByRole("button", { name: /scopeGroupSelected 2/ })).toBeVisible();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/scopeMatches\s*1/);
    expect(status).toHaveTextContent(/scopeTotalSelected\s*3/);
    fireEvent.click(screen.getByRole("button", { name: /clearScopeSearch/ }));
    expect(search).toHaveFocus();
    expect(search).toHaveValue("");
    expect(status).toHaveTextContent(/scopeMatches\s*2/);
    expect(screen.queryByText("venues.view")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("restores the search and originating page on leaving a group", () => {
    const catalog = Array.from({ length: 8 }, (_, i) => ({
      value: "resource" + i + ".read",
      label: "Read resource " + i,
    }));
    render(<ApiKeyScopePicker options={catalog} selected={[]} onChange={vi.fn()} />);
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "READ" } });
    fireEvent.click(screen.getByRole("button", { name: /table.nextPage/ }));
    fireEvent.click(screen.getAllByRole("button", { name: /searchWithin/ })[0]);
    fireEvent.change(search, { target: { value: "none" } });
    fireEvent.click(screen.getByRole("button", { name: /scopeGroups.*resource6/i }));
    expect(search).toHaveValue("READ");
    expect(search).toHaveFocus();
    expect(screen.getByText("resource6.read")).toBeVisible();
    expect(screen.queryByText("resource0.read")).toBeNull();
  });

  it("ranks an exact permission above longer prefix matches without changing codes", () => {
    const catalog = [...options.slice(10, 20), options[0]!];
    render(<ApiKeyScopePicker options={catalog} selected={[]} onChange={vi.fn()} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "REPORTS.1" } });
    expect(screen.getAllByRole("checkbox")[0]).toHaveTextContent("reports.1");
    expect(screen.getByText("reports.1")).toBeVisible();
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
    const selected = [
      "reports.1",
      "reports.2",
      "reports.3",
      "reports.4",
      "reports.5",
      "legacy.read",
    ];
    render(<ApiKeyScopeReview options={options} selected={selected} />);
    expect(screen.getByText("reports.5")).toBeVisible();
    expect(screen.queryByText("legacy.read")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /scopeMore/ }));
    for (const value of selected) expect(screen.getByText(value)).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /scopeLess/ }));
    expect(screen.queryByText("legacy.read")).toBeNull();
  });
});
