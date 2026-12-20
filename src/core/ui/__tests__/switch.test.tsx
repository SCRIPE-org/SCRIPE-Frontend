import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { Switch } from "../switch";

// Switch reads switchStyle off useSettings() and labels off useI18n() — both
// mocked at the module boundary, matching the project's hook-mocking convention.
vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ switchStyle: "default" }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

describe("Switch", () => {
  // Direction is a product decision, not a locale artifact: OFF is always
  // physically left, ON is always physically right, in English and Arabic
  // alike. The pin lives on the Root's own dir="ltr" attribute rather than on
  // a wrapper, so it must survive being rendered inside an ambient RTL tree.
  it('pins dir="ltr" on the Root even inside an RTL ancestor', () => {
    render(
      <div dir="rtl">
        <Switch aria-label="notifications" />
      </div>,
    );

    const root = screen.getByRole("switch");
    expect(root).toHaveAttribute("dir", "ltr");
  });

  it('pins dir="ltr" on the Root when unchecked, also inside an RTL ancestor', () => {
    render(
      <div dir="rtl">
        <Switch aria-label="notifications" checked={false} onCheckedChange={() => {}} />
      </div>,
    );

    const root = screen.getByRole("switch");
    expect(root).toHaveAttribute("dir", "ltr");
    expect(root).toHaveAttribute("data-state", "unchecked");
  });

  it("keeps the ON state's physical-right travel class regardless of RTL ancestor direction", () => {
    render(
      <div dir="rtl">
        <Switch aria-label="notifications" checked onCheckedChange={() => {}} />
      </div>,
    );

    const root = screen.getByRole("switch");
    // Root itself stays LTR-pinned...
    expect(root).toHaveAttribute("dir", "ltr");
    expect(root).toHaveAttribute("data-state", "checked");

    // ...and the thumb's travel class is a plain physical translate with no
    // rtl: variant, so it always lands on the physical right when checked.
    const thumbEl = root.querySelector("span");
    expect(thumbEl).not.toBeNull();
    expect(thumbEl?.className).toMatch(/data-\[state=checked\]:translate-x-5/);
    expect(thumbEl?.className).not.toMatch(/rtl:/);
  });

  it('also pins dir="ltr" on the label row when showLabels is used inside RTL', () => {
    render(
      <div dir="rtl">
        <Switch aria-label="notifications" showLabels onLabel="On" offLabel="Off" />
      </div>,
    );

    const root = screen.getByRole("switch");
    expect(root).toHaveAttribute("dir", "ltr");

    // The row wrapping [off][track][on] is itself dir="ltr", so the physical
    // left-to-right order of the three items never flips under RTL.
    const row = root.parentElement;
    expect(row).toHaveAttribute("dir", "ltr");
  });

  it("keeps checked hover on bg-nx-accent-fill (not bg-nx-accent) and high-contrast focus ring", () => {
    render(<Switch aria-label="notifications" checked onCheckedChange={() => {}} />);

    const root = screen.getByRole("switch");
    expect(root.className).toContain("border-nx-line-hi");
    expect(root.className).toContain("data-[state=checked]:bg-nx-accent-fill");
    expect(root.className).toContain("data-[state=checked]:enabled:hover:bg-nx-accent-fill");
    expect(root.className.split(/\s+/)).not.toContain(
      "data-[state=checked]:enabled:hover:bg-nx-accent",
    );
    expect(root.className).toContain("data-[state=checked]:focus-visible:border-nx-on-fill");

    const thumbEl = root.querySelector("span");
    expect(thumbEl?.className).toContain("bg-nx-ink-3");
    expect(thumbEl?.className).toContain("data-[state=checked]:bg-nx-on-fill");
  });

  it("blocks state changes when disabled or readOnly while preserving cursor/state contracts", () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <Switch aria-label="disabled-switch" disabled onCheckedChange={onCheckedChange} />
        <Switch aria-label="readonly-switch" readOnly onCheckedChange={onCheckedChange} />
      </>,
    );

    const disabledSwitch = screen.getByRole("switch", { name: "disabled-switch" });
    const readonlySwitch = screen.getByRole("switch", { name: "readonly-switch" });
    expect(disabledSwitch).toBeDisabled();
    expect(disabledSwitch.className).toContain("disabled:cursor-not-allowed");
    expect(readonlySwitch).toHaveAttribute("data-readonly", "true");
    expect(readonlySwitch.className).toContain("data-[readonly=true]:cursor-default");
  });

  it("treats loading as an alias for busy and blocks toggles while keeping live colors", () => {
    const onCheckedChange = vi.fn();
    render(
      <div dir="rtl">
        <Switch aria-label="saving-switch" checked loading onCheckedChange={onCheckedChange} />
      </div>,
    );

    const root = screen.getByRole("switch", { name: "saving-switch" });
    expect(root).toHaveAttribute("dir", "ltr");
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(root).toHaveAttribute("data-busy", "true");
    expect(root).not.toBeDisabled();
    root.click();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("prevents uncontrolled defaultChecked Switch from toggling while loading", () => {
    render(<Switch aria-label="uncontrolled-loading" defaultChecked loading />);
    const root = screen.getByRole("switch", { name: "uncontrolled-loading" });
    expect(root).toHaveAttribute("data-state", "checked");
    root.click();
    expect(root).toHaveAttribute("data-state", "checked");
  });
});
