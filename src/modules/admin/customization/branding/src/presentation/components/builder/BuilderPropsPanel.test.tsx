import { CustomHtmlPreview } from "./properties/CustomHtmlProperties";
import { render, fireEvent } from "@testing-library/react";
import { it, expect, describe, vi } from "vitest";
import { BuilderPropsPanel } from "./BuilderPropsPanel";
import { COMPONENT_CATALOG, type CanvasComponent } from "../../../domain/entities/CanvasComponent";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "ar", direction: "rtl" }),
}));

function setup(type: CanvasComponent["type"], locked = false) {
  const component: CanvasComponent = {
    id: "selected",
    type,
    gridColumn: "2 / 7",
    gridRow: "3 / 6",
    alignment: "start",
    verticalAlignment: "center",
    x: 15,
    y: 20,
    width: 240,
    height: 120,
    zIndex: 2,
    visible: true,
    locked,
    props: structuredClone(
      COMPONENT_CATALOG.find((entry) => entry.type === type)?.defaultProps ?? {},
    ),
  };
  return {
    component,
    onUpdate: vi.fn(),
    onUpdateProps: vi.fn(),
    onRemove: vi.fn(() => true),
    onDuplicate: vi.fn(),
    onToggleVisibility: vi.fn(),
    onReorderZ: vi.fn(),
    onLock: vi.fn(),
    onUnlock: vi.fn(),
    onResize: vi.fn(),
  };
}
describe("Builder properties", () => {
  it.each(COMPONENT_CATALOG)("renders $type settings without mutating the draft", ({ type }) => {
    const panel = setup(type);
    const before = structuredClone(panel.component);
    const view = render(<BuilderPropsPanel {...panel} positionMode="absolute" />);
    const entry = COMPONENT_CATALOG.find((item) => item.type === type);
    const sizes = view.getAllByRole("spinbutton");
    expect(sizes[2]).toHaveProperty("min", String(entry?.minWidth || 40));
    expect(sizes[3]).toHaveProperty("min", String(entry?.minHeight || 20));
    expect(view.queryByText("studio.builder.props.noSettings")).toBeNull();
    expect(
      view.getByText("studio.builder.props.componentSettings").nextElementSibling,
    ).toBeTruthy();
    expect(panel.component).toEqual(before);
    expect(panel.onUpdateProps).not.toHaveBeenCalled();
  });
  it.each(["heading", "subtitle"] as const)("sends only the Arabic text patch for %s", (type) => {
    const panel = setup(type);
    panel.component.props.text = "عنوان";
    const view = render(<BuilderPropsPanel {...panel} positionMode="grid" />);
    fireEvent.change(view.getByDisplayValue("عنوان"), { target: { value: "مرحبا بكم" } });
    expect(panel.onUpdateProps).toHaveBeenCalledWith("selected", { text: "مرحبا بكم" });
    expect(panel.component.props.text).toBe("عنوان");
    expect(panel.onUpdate).not.toHaveBeenCalled();
  });
  it("preserves grid endpoints, absolute size and lock state across mode changes", () => {
    const panel = setup("logo");
    const view = render(<BuilderPropsPanel {...panel} positionMode="grid" />);
    fireEvent.change(view.getAllByRole("spinbutton")[0], { target: { value: "4" } });
    expect(panel.onUpdate).toHaveBeenCalledWith("selected", { gridColumn: "4 / 7" });
    view.rerender(<BuilderPropsPanel {...panel} positionMode="absolute" />);
    fireEvent.change(view.getByDisplayValue("240"), { target: { value: "310" } });
    expect(panel.onResize).toHaveBeenCalledWith("selected", 310, 120);
    view.rerender(
      <BuilderPropsPanel
        {...panel}
        component={{ ...panel.component, locked: true }}
        positionMode="absolute"
      />,
    );
    expect(view.getByDisplayValue("240")).toHaveProperty("disabled", true);
  });
});

it("retains Arabic rich text, removes unsafe markup and handles missing content", () => {
  const view = render(
    <CustomHtmlPreview
      content={'<strong onclick="void(0)">مرحبا</strong><script>bad()</script>'}
      css={".example {color: red;}"}
    />,
  );
  expect(view.getByText("مرحبا").tagName).toBe("STRONG");
  expect(view.container.querySelector("script, [onclick]")).toBeNull();
  expect(view.container.querySelector("style")?.textContent).toContain(".example");
  view.rerender(<CustomHtmlPreview content={null} css={null} />);
  expect(view.getByText("studio.builder.props.noContentPreview").tagName).toBe("P");
  expect(view.container.querySelector("style")).toBeNull();
});
