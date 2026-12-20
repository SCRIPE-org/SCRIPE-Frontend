import { render, fireEvent, screen } from "@testing-library/react";
import { it, expect, describe, vi } from "vitest";
import { DashboardBuilderTab } from "./DashboardBuilderTab";
import { DEFAULT_DASHBOARD_SETTINGS } from "../../domain/entities/StudioDraft";
import { en } from "../../../../studio/locales/customization-studio.en";
import { ar } from "../../../../studio/locales/customization-studio.ar";

const locale = vi.hoisted(() => ({ language: "en" }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => {
    const language = locale.language;
    return {
      language,
      direction: language === "ar" ? "rtl" : "ltr",
      t: (key: string) => {
        let value: unknown = language === "ar" ? ar : en;
        for (const segment of key.split(".")) {
          if (!value || typeof value !== "object") return key;
          value = Reflect.get(value, segment);
        }
        return typeof value === "string" ? value : key;
      },
    };
  },
}));

describe.each(["en", "ar"])("Dashboard builder %s", (language) => {
  function setup() {
    locale.language = language;
    const labels = (language === "en" ? en : ar).studio.dashboard;
    const settings = structuredClone(DEFAULT_DASHBOARD_SETTINGS);
    const onUpdate = vi.fn();
    const view = render(<DashboardBuilderTab settings={settings} onUpdate={onUpdate} />);
    const toggle = (label: string) => fireEvent.click(screen.getByText(label));
    return { view, toggle, labels, settings, onUpdate };
  }
  it("keeps sections independently open and edits layout and logo without mutating the draft", () => {
    const { labels, toggle, onUpdate, settings } = setup();
    expect(screen.getByText(labels.layoutTemplate)).toBeTruthy();
    for (const label of Object.values(labels.section)) {
      if (label !== labels.section.layout) toggle(label);
    }
    expect(document.querySelectorAll('[aria-expanded="true"]')).toHaveLength(11);
    expect(onUpdate).not.toHaveBeenCalled();
    toggle(labels.section.layout);
    expect(screen.queryByText(labels.layoutTemplate)).toBeNull();
    fireEvent.change(screen.getByPlaceholderText(labels.logoTextPlaceholder), {
      target: { value: "نادي SCRIPE" },
    });
    expect(onUpdate).toHaveBeenCalledWith({ logoText: "نادي SCRIPE" });
    toggle(labels.section.layout);
    fireEvent.click(screen.getByText(labels.sidebarPositionRight));
    expect(onUpdate).toHaveBeenLastCalledWith({ sidebarPosition: "right" });
    expect(settings).toEqual(DEFAULT_DASHBOARD_SETTINGS);
  });
  it("exposes localized control names and emits the intended fields", () => {
    const { view, toggle, labels, settings, onUpdate } = setup();
    fireEvent.click(screen.getByRole("switch", { name: labels.collapsibleSidebar }));
    expect(onUpdate).toHaveBeenLastCalledWith({ collapsibleSidebar: !settings.collapsibleSidebar });
    toggle(labels.section.colors);
    view.rerender(
      <DashboardBuilderTab
        settings={{ ...settings, backgroundMode: "custom" }}
        onUpdate={onUpdate}
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: labels.customPrimary }), {
      target: { value: "#123456" },
    });
    expect(onUpdate).toHaveBeenLastCalledWith({ customPrimaryColor: "#123456" });
  });
  it("emits one partial patch per preset", () => {
    const { labels, toggle, onUpdate } = setup();
    toggle(labels.section.layout);
    toggle(labels.section.presets);
    for (const name of Object.values(labels.preset)) fireEvent.click(screen.getByText(name));
    expect(onUpdate).toHaveBeenCalledTimes(8);
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ layoutTemplate: "modern" }));
  });
  it("shows only controls for the selected background mode", () => {
    const { view, toggle, labels, settings, onUpdate } = setup();
    toggle(labels.section.colors);
    for (const mode of ["custom", "gradient", "preset"] as const) {
      fireEvent.click(screen.getByText(labels.bgMode[mode]));
      expect(onUpdate).toHaveBeenLastCalledWith({ backgroundMode: mode });
      view.rerender(
        <DashboardBuilderTab
          settings={{ ...settings, backgroundMode: mode }}
          onUpdate={onUpdate}
        />,
      );
      expect(Boolean(screen.queryByText(labels.gradientDirection))).toBe(mode === "gradient");
      expect(Boolean(screen.queryByText(labels.customPrimary))).toBe(mode === "custom");
    }
  });
});
