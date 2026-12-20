import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useDealPipelineSelection } from "./useDealPipelineSelection";

type Workflow = { id: string; entityType: string; code: string };
const state = vi.hoisted(() => ({
  activeDealWorkflowId: "manual",
  workflows: [] as Workflow[],
  setActiveWorkflow: vi.fn(),
}));

vi.mock("@modules/crm/types", () => ({
  useCrmWorkflowsStore: (select: (value: typeof state) => unknown) => select(state),
}));

it("waits for deal workflows, applies the preferred code once and respects manual selection", () => {
  const { rerender, result } = renderHook(() => useDealPipelineSelection("Sales"));
  state.workflows = [{ id: "lead", entityType: "lead", code: "Sales" }];
  rerender();
  expect(state.setActiveWorkflow).not.toHaveBeenCalled();
  state.workflows.push(
    { id: "default", entityType: "deal", code: "SALES" },
    { id: "manual", entityType: "deal", code: "Other" },
  );
  rerender();
  expect(state.setActiveWorkflow).toHaveBeenCalledWith("deal", "default");
  state.activeDealWorkflowId = "default";
  rerender();
  expect(result.current.activeDealWorkflow?.id).toBe("default");
  state.activeDealWorkflowId = "manual";
  rerender();
  expect(result.current.activeDealWorkflow?.id).toBe("manual");
  expect(state.setActiveWorkflow).toHaveBeenCalledTimes(1);
});
