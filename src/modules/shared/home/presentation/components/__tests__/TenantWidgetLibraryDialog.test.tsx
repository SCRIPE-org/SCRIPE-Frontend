import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { TenantWidgetLibraryDialog } from "../tenant-command-center/TenantWidgetLibraryDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

describe("TenantWidgetLibraryDialog accessibility and eligibility gating", () => {
  it("provides accessible names for search input and clear button", () => {
    render(
      <TenantWidgetLibraryDialog
        isOpen={true}
        onClose={vi.fn()}
        currentWidgets={[]}
        onAddWidget={vi.fn()}
        widgetAccess={{ hasPermission: () => true }}
      />,
    );
    const searchInput = screen.getByRole("textbox", {
      name: "tenantCommandCenter.library.searchPlaceholder",
    });
    fireEvent.change(searchInput, { target: { value: "revenue" } });
    const clearBtn = screen.getByRole("button", { name: "common.clear" });
    fireEvent.click(clearBtn);
    expect(searchInput).toHaveValue("");
  });

  it("fails closed when widgetAccess is omitted or lacks requiredPermission", () => {
    const onAddWidget = vi.fn();
    render(
      <TenantWidgetLibraryDialog
        isOpen={true}
        onClose={vi.fn()}
        currentWidgets={[]}
        onAddWidget={onAddWidget}
      />,
    );
    expect(screen.getByText("tenantCommandCenter.library.noWidgetsFound")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "tenantCommandCenter.library.addWidget" }),
    ).not.toBeInTheDocument();
    expect(onAddWidget).not.toHaveBeenCalled();
  });

  it("allows adding widgets when the user holds the required permission", () => {
    const onAddWidget = vi.fn();
    render(
      <TenantWidgetLibraryDialog
        isOpen={true}
        onClose={vi.fn()}
        currentWidgets={[]}
        onAddWidget={onAddWidget}
        widgetAccess={{ hasPermission: (p) => p === "dashboard.view" }}
      />,
    );
    const addButtons = screen.getAllByRole("button", {
      name: "tenantCommandCenter.library.addWidget",
    });
    expect(addButtons).toHaveLength(11);
    fireEvent.click(addButtons[0]);
    expect(onAddWidget).toHaveBeenCalledTimes(1);
  });
});
