import React, { useState } from "react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Dialog, DialogContent, DialogTitle } from "@core/ui/dialog";
import { TanStackCrudTable } from "./TanStackCrudTable";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? key,
    direction: "ltr",
  }),
}));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

function TableWithModalAction() {
  const [dialogOpen, setDialogOpen] = useState(false);
  return (
    <>
      <TanStackCrudTable
        data={[{ id: "row-1", name: "Item Alpha" }]}
        columns={[{ key: "name", label: "Name" }]}
        actions={[
          {
            label: "Open Modal",
            onClick: () => setDialogOpen(true),
          },
        ]}
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogTitle>Edit Dialog</DialogTitle>
          <button type="button">Inside Dialog</button>
        </DialogContent>
      </Dialog>
    </>
  );
}

describe("TanStackCrudTable row action dropdown onCloseAutoFocus", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("restores focus to the row Actions trigger when dismissed without opening a dialog", async () => {
    render(
      <TanStackCrudTable
        data={[{ id: "row-1", name: "Item Alpha" }]}
        columns={[{ key: "name", label: "Name" }]}
        actions={[{ label: "Edit", onClick: vi.fn() }]}
      />,
    );

    const triggers = screen.getAllByRole("button", { name: "Actions" });
    const trigger = triggers[0];
    trigger.focus();

    fireEvent.keyDown(trigger, { key: "Enter", code: "Enter" });

    const menuItem = await screen.findByRole("menuitem", { name: "Edit" });
    fireEvent.keyDown(menuItem, { key: "Escape", code: "Escape" });

    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("preserves focus inside a newly opened dialog instead of pulling focus back to the trigger", async () => {
    render(<TableWithModalAction />);

    const trigger = screen.getAllByRole("button", { name: "Actions" })[0];
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter", code: "Enter" });

    const menuItem = await screen.findByRole("menuitem", { name: "Open Modal" });
    fireEvent.click(menuItem);

    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    expect(document.activeElement).not.toBe(trigger);
  });
});
