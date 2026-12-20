import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SudoCancelledError } from "@core/store/useSudoStore";
import { useCrudActions } from "./useCrudActions";

const feedback = {
  operationSuccess: vi.fn(),
  operationError: vi.fn(),
  info: vi.fn(),
};

const translate = (key: string) => key;
function setup() {
  vi.clearAllMocks();
  const viewModel = {
    refreshItems: vi.fn().mockResolvedValue(undefined),
    setSelectedItems: vi.fn(),
    setIsCreateModalOpen: vi.fn(),
  };
  const config = { deleteService: vi.fn().mockResolvedValue(undefined), onCreateClick: vi.fn() };
  const { result } = renderHook(() =>
    useCrudActions<{ id: string; name: string }>({ viewModel, config, feedback, t: translate }),
  );
  return { viewModel, result, config };
}

describe("CRUD actions", () => {
  it("does not refresh a row without a callback", async () => {
    const { result, viewModel } = setup();
    await act(() =>
      result.current.handleIndividualAction({ label: "Missing" }, { id: "1", name: "A" }),
    );
    expect(viewModel.refreshItems).not.toHaveBeenCalled();
  });

  it("interpolates the selected name and executes only after confirmation", async () => {
    const { result, viewModel } = setup();
    const item = { id: "2", name: "علي" };
    const onClick = vi.fn();
    await act(() =>
      result.current.handleIndividualAction(
        {
          label: "Archive",
          confirmDescription: "Archive {{name}}?",
          onClick,
        },
        item,
      ),
    );
    expect(result.current.actionConfirmation.options.description).toBe("Archive علي?");
    expect(onClick).not.toHaveBeenCalled();
    await act(() => result.current.actionConfirmation.execute());
    expect(onClick).toHaveBeenCalledWith(item);
    expect(viewModel.refreshItems).toHaveBeenCalledOnce();
  });

  it("allows cancellation before bulk execution and clears selection only after success", async () => {
    const { viewModel, result } = setup();
    const onClick = vi.fn().mockResolvedValue(undefined);
    const request = () =>
      result.current.handleBulkAction({ label: "Archive", requiresConfirmation: true, onClick }, [
        "2",
        "1",
      ]);
    await act(request);
    act(() => result.current.actionConfirmation.cancel());
    expect(onClick).not.toHaveBeenCalled();
    expect(viewModel.setSelectedItems).not.toHaveBeenCalled();
    await act(request);
    await act(() => result.current.actionConfirmation.execute());
    expect(onClick).toHaveBeenCalledWith(["2", "1"]);
    expect(viewModel.setSelectedItems).toHaveBeenCalledWith([]);
    expect(onClick).toHaveBeenCalledBefore(viewModel.setSelectedItems);
    expect(viewModel.setSelectedItems).toHaveBeenCalledBefore(viewModel.refreshItems);
  });

  it("keeps selection and leaves failure feedback to the bulk caller", async () => {
    const { viewModel, result } = setup();
    await act(() =>
      result.current.handleBulkAction(
        {
          label: "Archive",
          onClick: vi.fn().mockRejectedValue(new Error("rejected")),
        },
        ["1"],
      ),
    );
    expect(viewModel.setSelectedItems).not.toHaveBeenCalled();
    expect(viewModel.refreshItems).not.toHaveBeenCalled();
    expect(feedback.operationError).not.toHaveBeenCalled();
  });

  it("preserves the pending delete after sudo cancellation and refreshes once on retry", async () => {
    const { viewModel, result, config } = setup();
    config.deleteService.mockRejectedValueOnce(new SudoCancelledError("cancelled"));
    await act(() => result.current.handleDelete({ id: "4", name: "ملعب" }));
    expect(config.deleteService).not.toHaveBeenCalled();
    await act(() => result.current.actionConfirmation.execute());
    expect(result.current.actionConfirmation.isOpen).toBe(true);
    expect(feedback.info).toHaveBeenCalledTimes(1);
    expect(feedback.operationError).not.toHaveBeenCalled();
    expect(viewModel.refreshItems).not.toHaveBeenCalled();
    await act(() => result.current.actionConfirmation.execute());
    expect(config.deleteService).toHaveBeenLastCalledWith("4");
    expect(feedback.operationSuccess).toHaveBeenCalledWith("Delete", "ملعب");
    expect(viewModel.refreshItems).toHaveBeenCalledTimes(1);
    expect(result.current.actionConfirmation.isOpen).toBe(false);
  });

  it("keeps custom create navigation exclusive and refreshes after global actions", async () => {
    const { viewModel, result, config } = setup();
    act(() => result.current.handleCreateClick());
    expect(config.onCreateClick).toHaveBeenCalledOnce();
    expect(viewModel.setIsCreateModalOpen).not.toHaveBeenCalled();
    const onClick = vi.fn().mockResolvedValue(undefined);
    await act(() => result.current.handleCustomAction({ label: "Sync", onClick }));
    expect(onClick).toHaveBeenCalledBefore(viewModel.refreshItems);
  });
});
