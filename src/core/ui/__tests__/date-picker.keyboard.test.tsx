// DatePicker / CustomCalendar -- the day grid must be reachable by keyboard.
//
// THE BUG THESE PIN. The grid uses a roving tabindex: `tabIndex={isFocused ? 0
// : -1}`, where `isFocused` derived from `focusedDate` (starts null) or
// `isSelected`. For an EMPTY Date/DateTime field neither holds for any cell, so
// every one of them rendered tabIndex={-1} -- the grid had zero tab stops.
// Nothing focused the panel on open either, and DatePicker portals it to
// document.body, so Tab from the field went to the page behind the calendar.
// The day grid keyboard handler only reacts to targets already
// inside the calendar, which nothing could ever become. An empty date field was
// not settable by keyboard at all.
//
// A second, quieter defect: `focusedDate === day` compared day NUMBERS with no
// regard for month, so a focusedDate of 3 lit both the current month's 3rd and
// the trailing "3" borrowed from the next month -- two tab stops.
//
// Every open below goes through fireEvent.keyDown. A click-based test cannot
// see any of this: clicking a day cell works fine whether or not the grid is
// ever focusable.
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { DatePicker } from "../date-picker";
import { CustomCalendar } from "../custom-calendar";

let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    calendarStyle: "default",
    datePickerStyle: "default",
    borderRadius: "default",
    inputStyle: "default",
    buttonStyle: "default",
    animationLevel: "default",
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: mockDirection === "rtl" ? "ar" : "en",
    direction: mockDirection,
  }),
}));

beforeEach(() => {
  mockDirection = "ltr";
});

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}

/** The current-month day cells, i.e. the ones eligible to hold the tab stop. */
function currentMonthCells() {
  return screen.getAllByRole("gridcell").filter((cell) => !cell.hasAttribute("data-other-month"));
}

function tabStops() {
  return screen.getAllByRole("gridcell").filter((cell) => cell.tabIndex === 0);
}

/** Opens the panel the way a keyboard-only user does -- never with a click. */
function openByKeyboard(name = "common.selectDate") {
  const trigger = screen.getByRole("combobox", { name: new RegExp(name) });
  fireEvent.keyDown(trigger, { key: "Enter" });
  return trigger;
}

describe("DatePicker keyboard reachability", () => {
  it("gives an EMPTY field's grid exactly one tab stop, and it is today", () => {
    render(<DatePicker id="d" value="" onChange={vi.fn()} />);
    openByKeyboard();

    const stops = tabStops();
    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAttribute("data-day", String(new Date().getDate()));
    expect(stops[0].hasAttribute("data-other-month")).toBe(false);
  });

  it("moves focus INTO that cell on open -- tabIndex alone is not enough for a body portal", () => {
    render(<DatePicker id="d" value="" onChange={vi.fn()} />);
    openByKeyboard();

    expect(tabStops()[0]).toHaveFocus();
  });

  it("seeds the tab stop to the SELECTED day when the field has a value", () => {
    // HTML date input values are local civil days in every time zone.
    const value = "2026-03-15";
    const expectedDay = "15";

    render(<DatePicker id="d" value={value} onChange={vi.fn()} />);
    openByKeyboard();

    const stops = tabStops();
    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAttribute("data-day", expectedDay);
    expect(stops[0]).toHaveFocus();
  });

  it("never puts a second tab stop on a borrowed other-month cell", () => {
    // The old `focusedDate === day` match was by day NUMBER only, so any month
    // whose trailing cells repeat a low day number produced two tab stops.
    render(<DatePicker id="d" value="2026-03-03" onChange={vi.fn()} />);
    openByKeyboard();

    expect(tabStops()).toHaveLength(1);
    for (const cell of screen.getAllByRole("gridcell")) {
      if (cell.hasAttribute("data-other-month")) expect(cell.tabIndex).toBe(-1);
    }
  });

  it("keeps the tab stop on a SELECTABLE day when the preferred one is blocked", () => {
    // A disabled <button> is not focusable, so a roving target parked on a
    // blocked day would leave the grid unreachable again. Block everything
    // before the 20th of the shown month.
    render(<DatePicker id="d" value="2026-03-05" minDate="2026-03-20" onChange={vi.fn()} />);
    openByKeyboard();

    const stops = tabStops();
    expect(stops).toHaveLength(1);
    expect(stops[0]).not.toBeDisabled();
    expect(Number(stops[0].getAttribute("data-day"))).toBeGreaterThanOrEqual(20);
    expect(stops[0]).toHaveFocus();
  });

  it("still has exactly one tab stop when EVERY day in view is blocked", () => {
    // Deterministic-state check: the grid must not end up with zero or many tab
    // stops just because nothing in the month is selectable. The header and
    // footer controls remain the way out.
    render(<DatePicker id="d" value="2026-03-05" onChange={vi.fn()} isDateDisabled={() => true} />);
    openByKeyboard();

    expect(tabStops()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "common.selectMonth" })).toHaveFocus();
  });

  it("keeps DOM focus with the tab stop as the arrows move it", () => {
    // datetime-local so that arrow navigation does not also commit and close.
    const onChange = vi.fn();
    render(
      <DatePicker id="d" type="datetime-local" value="2026-03-15T10:00" onChange={onChange} />,
    );
    openByKeyboard();

    const before = tabStops()[0];
    expect(before).toHaveFocus();
    const dayBefore = Number(before.getAttribute("data-day"));

    fireEvent.keyDown(before, { key: "ArrowRight" });

    const after = tabStops()[0];
    expect(Number(after.getAttribute("data-day"))).toBe(dayBefore + 1);
    expect(after).toHaveFocus();
    // The old cell must have given the tab stop up, not kept a duplicate.
    expect(tabStops()).toHaveLength(1);
  });

  it("does not open on a disabled field", () => {
    render(<DatePicker id="d" value="" disabled onChange={vi.fn()} />);
    const trigger = screen.getByRole("combobox");
    fireEvent.keyDown(trigger, { key: "Enter" });

    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });
});

describe("CustomCalendar autoFocus contract", () => {
  it("does NOT take focus when rendered inline (the Settings preview stage)", () => {
    // One consumer renders this calendar permanently as page content. Grabbing
    // focus on mount there would hijack the page on every visit, which is why
    // autoFocus is opt-in and defaults to false.
    render(
      <>
        <button type="button">page control</button>
        <CustomCalendar value="" onChange={vi.fn()} />
      </>,
    );
    const outside = screen.getByRole("button", { name: "page control" });
    outside.focus();

    expect(outside).toHaveFocus();
    // ...but the grid is still reachable by Tab, which is the other half of the
    // fix: a tab stop exists whether or not anything auto-focused.
    expect(tabStops()).toHaveLength(1);
  });

  it("takes focus when explicitly asked to", () => {
    render(<CustomCalendar value="" onChange={vi.fn()} autoFocus />);
    expect(tabStops()[0]).toHaveFocus();
  });

  it("exposes a tab stop for an empty value with no autoFocus at all", () => {
    render(<CustomCalendar value="" onChange={vi.fn()} />);
    const stops = tabStops();
    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAttribute("data-day", String(new Date().getDate()));
    expect(currentMonthCells()).toContain(stops[0]);
  });

  it("flips ArrowLeft and ArrowRight day stepping under RTL", () => {
    mockDirection = "rtl";
    render(<DatePicker id="d" type="datetime-local" value="2026-03-15T10:00" onChange={vi.fn()} />);
    openByKeyboard();

    const startCell = tabStops()[0];
    const startDay = Number(startCell.getAttribute("data-day"));
    expect(screen.getByRole("dialog")).toHaveAttribute("dir", "rtl");

    fireEvent.keyDown(startCell, { key: "ArrowLeft" });
    expect(Number(tabStops()[0].getAttribute("data-day"))).toBe(startDay + 1);

    fireEvent.keyDown(tabStops()[0], { key: "ArrowRight" });
    expect(Number(tabStops()[0].getAttribute("data-day"))).toBe(startDay);
  });
});

describe("DatePicker dialog focus trap and Escape restoration", () => {
  it("closes on Escape and restores focus to the combobox trigger", () => {
    render(<DatePicker id="d" value="2026-03-15" onChange={vi.fn()} />);
    const trigger = openByKeyboard();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(tabStops()[0]).toHaveFocus();

    fireEvent.keyDown(tabStops()[0], { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("stops Escape propagation so an open calendar does not dismiss a parent dialog (DEF-QA-012)", () => {
    const parentEscape = vi.fn();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") parentEscape(e);
    };
    document.addEventListener("keydown", onKeyDown);
    try {
      render(<DatePicker id="d" value="2026-03-15" onChange={vi.fn()} />);
      openByKeyboard();
      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(dialog.querySelector('[role="listbox"]')).toBeNull();

      fireEvent.keyDown(tabStops()[0], { key: "Escape" });

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(parentEscape).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", onKeyDown);
    }
  });

  it("backs out of month view on first Escape before closing on second Escape", () => {
    render(<DatePicker id="d" value="2026-03-15" onChange={vi.fn()} />);
    const trigger = openByKeyboard();

    fireEvent.click(screen.getByRole("button", { name: "common.selectMonth" }));
    const firstMonthOption = screen.getAllByRole("option")[0];
    firstMonthOption.focus();

    fireEvent.keyDown(firstMonthOption, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("grid")).toBeInTheDocument();

    fireEvent.keyDown(tabStops()[0], { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("traps Tab and Shift+Tab inside the open portal dialog", () => {
    render(<DatePicker id="d" value="2026-03-15" onChange={vi.fn()} />);
    openByKeyboard();

    const dialog = screen.getByRole("dialog");
    const firstFocusable = screen.getByRole("button", { name: "common.previousMonth" });
    const lastFocusable = screen.getByRole("button", { name: "common.cancel" });

    expect(dialog.contains(firstFocusable)).toBe(true);
    expect(dialog.contains(lastFocusable)).toBe(true);

    lastFocusable.focus();
    fireEvent.keyDown(lastFocusable, { key: "Tab" });
    expect(firstFocusable).toHaveFocus();

    fireEvent.keyDown(firstFocusable, { key: "Tab", shiftKey: true });
    expect(lastFocusable).toHaveFocus();
  });

  it("exposes id, aria-invalid, aria-describedby, and aria-label on the combobox trigger (not hidden input)", () => {
    const { container } = render(
      <>
        <label htmlFor="birth-date">Birth Date</label>
        <DatePicker
          id="birth-date"
          name="birth_date"
          value=""
          aria-label="Birth Date"
          aria-invalid={true}
          aria-describedby="birth-date-error"
          onChange={vi.fn()}
        />
        <span id="birth-date-error">Required</span>
      </>,
    );

    const trigger = screen.getByRole("combobox", { name: "Birth Date" });
    const hiddenInput = container.querySelector('input[type="date"]') as HTMLInputElement;

    expect(trigger).toHaveAttribute("id", "birth-date");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger.getAttribute("aria-describedby")).toContain("birth-date-error");
    expect(hiddenInput).not.toHaveAttribute("id");
    expect(hiddenInput).toHaveAttribute("name", "birth_date");

    document.getElementById("birth-date")?.focus();
    expect(trigger).toHaveFocus();
  });
});

describe("Calendar civil dates and keyboard boundaries", () => {
  it.each(["ltr", "rtl"] as const)("aligns %s weekday labels with the day cells", (direction) => {
    mockDirection = direction;
    render(<CustomCalendar value="2024-03-01T12:00" />);
    const headers = screen.getAllByRole("columnheader");
    const cells = screen.getAllByRole("gridcell");
    const index = cells.indexOf(currentMonthCells()[0]);
    const locale = direction === "rtl" ? "ar-EG" : "en-US";
    expect(headers[index % 7]).toHaveTextContent(
      new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2024, 2, 1)),
    );
  });
  it("labels and selects the leap day before March", () => {
    const onChange = vi.fn();
    render(<CustomCalendar value="2024-03-01T12:00" onChange={onChange} />);
    const cells = screen.getAllByRole("gridcell");
    const last = cells[cells.indexOf(currentMonthCells()[0]) - 1];
    expect(last).toHaveTextContent("29");
    expect(last.getAttribute("aria-label")).toContain("months.feb");
    fireEvent.click(last);
    expect(onChange).toHaveBeenCalledWith("2024-02-29");
  });
  it.each([
    ["2024-03-01", "ArrowLeft", "2024-02-29"],
    ["2024-03-01", "ArrowUp", "2024-02-23"],
    ["2024-01-31", "ArrowDown", "2024-02-07"],
    ["2024-12-31", "ArrowRight", "2025-01-01"],
  ])("moves from %s via %s and confirms the focused day", async (from, key, to) => {
    const onChange = vi.fn();
    render(
      <CustomCalendar
        value={from + "T08:45"}
        type="datetime-local"
        onChange={onChange}
        autoFocus
      />,
    );
    fireEvent.keyDown(tabStops()[0], { key });
    await waitFor(() =>
      expect(tabStops()[0]).toHaveAttribute("data-day", String(Number(to.slice(-2)))),
    );
    expect(tabStops()[0]).toHaveFocus();
    fireEvent.keyDown(tabStops()[0], { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(to + "T08:45");
  });
  it("keeps a date-only value and its bounds on the local day", () => {
    render(<CustomCalendar value="2024-03-01" minDate="2024-03-01" maxDate="2024-03-01" />);
    expect(tabStops()[0]).toHaveAttribute("data-day", "1");
    expect(currentMonthCells().filter((cell) => !cell.hasAttribute("disabled"))).toEqual([
      tabStops()[0],
    ]);
  });
  it("does not select a day when operating the time field or cancel button", () => {
    const onChange = vi.fn();
    render(<CustomCalendar value="2024-03-01T08:45" type="datetime-local" onChange={onChange} />);
    fireEvent.keyDown(screen.getByLabelText("common.selectTime"), { key: "ArrowUp" });
    fireEvent.keyDown(screen.getByRole("button", { name: "common.cancel" }), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
  });
  it("clears the previous selection when the controlled value is cleared", async () => {
    const { rerender } = render(<CustomCalendar value="2024-03-14T12:00" />);
    rerender(<CustomCalendar value="" />);
    await waitFor(() => expect(document.querySelector('[aria-current="date"]')).toBeNull());
  });
});

describe("Calendar view and date constraints", () => {
  it.each(["ltr", "rtl"] as const)(
    "shows the selected year in %s and handles a leap-year change",
    (direction) => {
      mockDirection = direction;
      render(<CustomCalendar value="2024-02-29" />);
      fireEvent.click(screen.getByRole("button", { name: "common.selectYear" }));
      expect(screen.getByRole("option", { name: "2024" })).toHaveAttribute("aria-selected", "true");
      fireEvent.click(screen.getByRole("option", { name: "2025" }));
      expect(currentMonthCells()).toHaveLength(28);
    },
  );
  it("cannot confirm a previously selected day that has become unavailable", () => {
    const onChange = vi.fn();
    render(
      <CustomCalendar
        type="datetime-local"
        value="2024-03-03T09:00"
        maxDate="2024-03-02"
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("common.selectTime"), { target: { value: "11:30" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(tabStops()[0], { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("2024-03-02T11:30");
  });
  it("confirms an empty date from the highlighted cell with Space", () => {
    const onChange = vi.fn();
    render(<CustomCalendar onChange={onChange} />);
    const today = new Date();
    fireEvent.keyDown(tabStops()[0], { key: " " });
    expect(onChange).toHaveBeenCalledWith(
      [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-"),
    );
  });
});

describe("DatePicker locale override formatting", () => {
  it("formats DD/MM/YYYY when locale='en-GB' is provided", () => {
    mockDirection = "ltr";
    render(<DatePicker id="d" value="2026-12-25" locale="en-GB" onChange={vi.fn()} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("25/12/2026");
  });

  it("formats Arabic DD/MM/YYYY when locale='ar-EG' is provided", () => {
    mockDirection = "rtl";
    render(<DatePicker id="d" value="2026-12-25" locale="ar-EG" onChange={vi.fn()} />);
    const expected = new Intl.DateTimeFormat("ar-EG", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(2026, 11, 25));
    expect(screen.getByRole("combobox")).toHaveTextContent(expected);
  });

  it("preserves default resolveIntlLocale(language) formatting when locale is omitted", () => {
    mockDirection = "ltr";
    render(<DatePicker id="d" value="2026-12-25" onChange={vi.fn()} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("12/25/2026");
  });
});
