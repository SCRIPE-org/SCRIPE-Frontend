import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrmWorkflowFullscreenStudio } from "./CrmWorkflowFullscreenStudio";

vi.mock("@modules/crm/shared", () => ({
  CrmSmartGuideModal: ({ open }: { open: boolean }) =>
    open ? <dialog open aria-label="Smart Guide" /> : null,
}));

vi.mock("./CrmWorkflowCanvas2D", () => ({
  CrmWorkflowCanvas2D: () => <div data-testid="mock-workflow-canvas" />,
}));

vi.mock("./CrmWorkflowInspectorPanel", () => ({
  CrmWorkflowInspectorPanel: ({ onStageChange }: { onStageChange?: (s: unknown) => void }) => (
    <div data-testid="mock-workflow-inspector">
      <input
        aria-label="Stage Label Input"
        defaultValue="Stage A"
        onChange={() => onStageChange?.({ stageKey: "s1", labelEn: "Stage B" })}
      />
    </div>
  ),
}));

function makeProps(
  overrides: Partial<React.ComponentProps<typeof CrmWorkflowFullscreenStudio>> = {},
) {
  return {
    t: (k: string) => k,
    isAr: false,
    canManagePipelines: true,
    workflows: [
      {
        id: "wf-1",
        nameEn: "Lead Pipeline",
        nameAr: "مسار العملاء",
        entityType: "Lead",
        isDefault: true,
        isActive: true,
        stages: [],
        transitions: [],
      },
    ] as never,
    selectedWorkflow: {
      id: "wf-1",
      nameEn: "Lead Pipeline",
      nameAr: "مسار العملاء",
      entityType: "Lead",
      isDefault: true,
      isActive: true,
      stages: [],
      transitions: [],
    } as never,
    selectedWorkflowId: "wf-1",
    activeEntity: "Lead" as never,
    viewMode: "2d" as never,
    setViewMode: vi.fn(),
    zoom: 1,
    setZoom: vi.fn(),
    activeStages: [],
    transitions: [],
    selectedStage: null,
    selectedTransition: null,
    selectedStageKey: null,
    selectedTransitionId: null,
    setSelectedStageKey: vi.fn(),
    setSelectedTransitionId: vi.fn(),
    hasChanges: false,
    validationBanner: null,
    setValidationBanner: vi.fn(),
    crmCustomFields: [],
    onSelectWorkflow: vi.fn(),
    onSwitchEntity: vi.fn(),
    onBackToList: vi.fn(),
    onResetDraft: vi.fn(),
    onSave: vi.fn(),
    onValidateRules: vi.fn(),
    onOpenAddStage: vi.fn(),
    onOpenAddTransition: vi.fn(),
    onOpenRuleForStage: vi.fn(),
    onNodeMove: vi.fn(),
    onStageChange: vi.fn(),
    onMoveOrder: vi.fn(),
    onRemoveStage: vi.fn(),
    onTransitionChange: vi.fn(),
    onDeleteTransition: vi.fn(),
    onCreateTransition: vi.fn(),
    onAddCrmCustomField: vi.fn(),
    ...overrides,
  };
}

describe("CrmWorkflowFullscreenStudio Escape, dialog semantics, focus trap & RTL", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders as modal dialog, flips back arrow in RTL, closes on Escape, and traps Tab", () => {
    const onBackToList = vi.fn();
    render(<CrmWorkflowFullscreenStudio {...makeProps({ isAr: true, onBackToList })} />);

    const dialog = screen.getByTestId("crm-workflow-fullscreen-studio");
    expect(dialog).toHaveAttribute("role", "dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const backButton = screen.getByTestId("studio-back-to-list-btn");
    const backArrowSvg = backButton.querySelector("svg");
    expect(backArrowSvg?.getAttribute("class")).toContain("rtl:rotate-180");

    // Verify Tab wraps from the last focusable button back to the first focusable button inside studio
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    expect(focusables.length).toBeGreaterThan(1);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    last.focus();
    fireEvent.keyDown(document, { key: "Tab", code: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", code: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    expect(onBackToList).toHaveBeenCalledTimes(1);
  });

  it("does not close the studio on Escape when a nested dialog is open", () => {
    const onBackToList = vi.fn();
    render(<CrmWorkflowFullscreenStudio {...makeProps({ onBackToList })} />);

    const nested = document.createElement("div");
    nested.setAttribute("role", "alertdialog");
    document.body.appendChild(nested);

    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    expect(onBackToList).not.toHaveBeenCalled();

    nested.remove();
  });

  it("retains inspector input focus when onBackToList reference changes on label edits and calls latest Escape callback", () => {
    const firstBack = vi.fn();
    const secondBack = vi.fn();
    const { rerender } = render(
      <CrmWorkflowFullscreenStudio {...makeProps({ onBackToList: firstBack })} />,
    );

    const input = screen.getByLabelText("Stage Label Input") as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "Stage B" } });
    rerender(
      <CrmWorkflowFullscreenStudio
        {...makeProps({ onBackToList: secondBack, hasChanges: true })}
      />,
    );

    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
    expect(firstBack).not.toHaveBeenCalled();
    expect(secondBack).toHaveBeenCalledTimes(1);
  });
});
