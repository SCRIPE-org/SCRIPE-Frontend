import { render, fireEvent, screen } from "@testing-library/react";
import { it, expect, describe, vi } from "vitest";
import { InlineEditor } from "../BlockEditors";
import { createDefaultBlock } from "./createDefaultBlock";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en", direction: "ltr" }),
}));
const types = [
  "text",
  "image",
  "featureList",
  "testimonial",
  "ctaButton",
  "divider",
  "heading",
  "badge",
  "spacer",
  "alert",
  "statsRow",
  "socialLinks",
  "logoCloud",
  "rating",
  "iconRow",
  "video",
  "countdown",
  "accordion",
  "progressSteps",
  "avatarStack",
  "gradientText",
] as const;
describe("Branding studio block editors", () => {
  it.each(types)("renders %s and toggles visibility without changing saved properties", (type) => {
    const block = createDefaultBlock(type, (key) => key);
    expect(block.type).toBe(type);
    const before = structuredClone(block);
    const onChange = vi.fn();
    const { container, rerender } = render(<InlineEditor block={block} onChange={onChange} />);
    expect(container.children.length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole("button", { name: "studio.block.opt.hideBlock" }));
    expect(block).toEqual(before);
    expect(onChange).toHaveBeenCalledWith({
      ...before,
      props: { ...before.props, visible: false },
    });
    rerender(<InlineEditor block={onChange.mock.calls[0][0]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "studio.block.opt.showBlock" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...before,
      props: { ...before.props, visible: true },
    });
  });
  it("preserves layout while editing Arabic text and enforces the content limit", () => {
    const onChange = vi.fn();
    render(
      <InlineEditor
        block={{ type: "text", props: { alignment: "right", content: "", visible: true } }}
        onChange={onChange}
      />,
    );
    const content = "مرحبا".repeat(110);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: content } });
    expect(onChange).toHaveBeenCalledWith({
      type: "text",
      props: { alignment: "right", content: content.slice(0, 500), visible: true },
    });
  });
});
