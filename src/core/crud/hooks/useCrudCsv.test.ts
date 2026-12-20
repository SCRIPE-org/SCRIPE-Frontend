import { renderHook } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { expect, it, vi } from "vitest";
import { downloadBlobFile } from "@core/common/file-download";
import { useCrudCsv } from "./useCrudCsv";

const session = vi.hoisted(() => ({ id: "alice", tenantId: "one", impersonated: "alpha" }));
vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (select: (state: { user: typeof session }) => unknown) => select({ user: session }),
}));
vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => session.impersonated,
}));
vi.mock(import("@core/common/file-download"), async (original) => ({
  ...(await original()),
  downloadBlobFile: vi.fn(),
}));

function setup() {
  const viewModel = {
    createItem: vi.fn(),
    refreshItems: vi.fn(),
    items: [
      { id: "1", name: "Hidden", secret: "No" },
      { id: "2", name: "Visible", secret: "Private" },
    ],
    selectedItems: ["2"],
  };
  const feedback = { operationSuccess: vi.fn(), operationError: vi.fn() };
  const hook = renderHook(() =>
    useCrudCsv({
      viewModel,
      feedback,
      t: (key) => key,
      resourceName: "venues",
      canImport: true,
      columns: [
        { key: "name", label: "Name" },
        { key: "secret", label: "Secret" },
      ],
      effectiveIsFieldRestricted: (key) => key === "secret",
    }),
  );
  return { ...hook, viewModel, feedback };
}

it.each(["id", "tenantId", "impersonated"] as const)(
  "discards a pending read across a round trip in %s",
  async (key) => {
    const { result, rerender, viewModel, feedback } = setup();
    const initial = session[key];
    const input = { value: "venues.csv", files: [{ text: async () => "Name\nOne" }] };
    const pending = result.current.handleCsvImportFile({
      currentTarget: input,
    } as unknown as ChangeEvent<HTMLInputElement>);
    try {
      session[key] = "other";
      rerender();
    } finally {
      session[key] = initial;
      rerender();
    }
    await pending;
    expect(input.value).toBe("");
    expect(viewModel.createItem).not.toHaveBeenCalled();
    expect(viewModel.refreshItems).not.toHaveBeenCalled();
    expect(feedback.operationSuccess).not.toHaveBeenCalled();
    expect(feedback.operationError).not.toHaveBeenCalled();
  },
);

it("downloads only selected rows and permitted columns", async () => {
  const { result } = setup();
  result.current.handleCsvExport();
  expect(downloadBlobFile).toHaveBeenCalledWith(expect.any(Blob), "venues-export.csv");
  const [blob] = vi.mocked(downloadBlobFile).mock.calls[0];
  const text = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
  expect(text).toContain("Visible");
  expect(text).not.toMatch(/Hidden|Secret|Private/);
});
