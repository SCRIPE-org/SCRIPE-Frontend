import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  DetailSheet,
  DetailSheetHeader,
  DetailSheetBody,
  DetailSheetFooter,
} from "../detail-sheet";

let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: mockDirection,
  }),
}));

describe("DetailSheet", () => {
  it("renders side='end' as right in LTR and left in RTL, with sr-only title and Escape close", () => {
    const onOpenChange = vi.fn();
    mockDirection = "ltr";

    const { rerender } = render(
      <DetailSheet open onOpenChange={onOpenChange} title="Enrollment Details">
        <DetailSheetHeader>Header</DetailSheetHeader>
        <DetailSheetBody>Body Content</DetailSheetBody>
        <DetailSheetFooter>Footer</DetailSheetFooter>
      </DetailSheet>,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("dir", "ltr");
    expect(dialog.className).toContain("right-0");
    expect(screen.getByText("Enrollment Details")).toHaveClass("sr-only");
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Switch to RTL -> side="end" lands on physical left edge
    mockDirection = "rtl";
    rerender(
      <DetailSheet open onOpenChange={onOpenChange} title="Enrollment Details">
        <DetailSheetHeader>Header</DetailSheetHeader>
        <DetailSheetBody>Body Content</DetailSheetBody>
        <DetailSheetFooter>Footer</DetailSheetFooter>
      </DetailSheet>,
    );

    const rtlDialog = screen.getByRole("dialog");
    expect(rtlDialog).toHaveAttribute("dir", "rtl");
    expect(rtlDialog.className).toContain("left-0");

    fireEvent.keyDown(rtlDialog, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
