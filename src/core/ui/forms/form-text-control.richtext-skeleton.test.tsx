import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WorkspaceI18nProvider } from "@core/providers/workspace-i18n-provider";
import { FormTextControl } from "./FormTextControl";
import type { FieldConfig } from "./form-field-types";

// Suspend indefinitely so React.Suspense keeps rendering the richtext fallback skeleton.
vi.mock("@core/ui/rich-text-editor", () => {
  const pending = new Promise<never>(() => {});
  return {
    RichTextEditor: () => {
      throw pending;
    },
  };
});

function renderRichTextControl(field: FieldConfig) {
  return render(
    <WorkspaceI18nProvider initialLanguage="en">
      <FormTextControl
        field={field}
        value=""
        onChange={vi.fn()}
        required={false}
        fieldDisabled={false}
        inert={false}
        readOnly={false}
        invalid={false}
        inputHeight="h-10"
      />
    </WorkspaceI18nProvider>,
  );
}

describe("FormTextControl richtext Suspense skeleton", () => {
  it("renders a block-shaped skeleton with default 200px minHeight rather than a fixed h-10 control skeleton", () => {
    const { container } = renderRichTextControl({
      name: "description",
      label: "Description",
      type: "richtext",
    });

    const skeleton = container.querySelector('[data-skeleton="box"]');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton?.className).toContain("rounded-nx-md");
    expect(skeleton?.className).toContain("w-full");
    expect(skeleton?.className).not.toContain("h-10");
    expect(skeleton?.className).not.toContain("rounded-nx-control");
    expect(skeleton).toHaveStyle({ minHeight: "200px" });
  });

  it("preserves custom row-derived minHeight on the richtext block skeleton", () => {
    const { container } = renderRichTextControl({
      name: "notes",
      label: "Notes",
      type: "richtext",
      rows: 12,
    });

    const skeleton = container.querySelector('[data-skeleton="box"]');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton?.className).toContain("rounded-nx-md");
    expect(skeleton?.className).not.toContain("h-10");
    expect(skeleton).toHaveStyle({ minHeight: "240px" });
  });
});
