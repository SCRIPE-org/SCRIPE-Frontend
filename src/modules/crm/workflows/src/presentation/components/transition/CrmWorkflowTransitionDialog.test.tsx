import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CrmWorkflowTransitionDialog } from "./CrmWorkflowTransitionDialog";
import type { EvaluatedWorkflowTransition } from "../../../domain/constants/crmWorkflowRuleCatalogAndEval";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (params?.defaultValue) return String(params.defaultValue);
      return key;
    },
    language: "en",
  }),
}));

vi.mock("../../../../di", () => ({
  getCrmContainer: () => ({
    entityLookup: {
      searchEntities: vi.fn().mockResolvedValue([
        {
          id: "enc_contact_1",
          canonicalContactId: "enc_contact_1",
          kind: "canonicalContact",
          label: "Al-Ahli Club",
          isVerified: true,
        },
      ]),
      quickCreateEntity: vi.fn(),
    },
  }),
}));

function makeEvalResult(
  overrides: Partial<EvaluatedWorkflowTransition> = {},
): EvaluatedWorkflowTransition {
  return {
    allowed: true,
    status: "allowed_screen_required",
    requiresScreen: true,
    requiresVerifiedContact: false,
    requiresFinancialForecast: true,
    requiresCloseNotes: false,
    requiresLossReason: false,
    requiresReopenReason: false,
    promptForComment: false,
    shouldTriggerDealConversion: false,
    triggerDealConversion: false,
    isBackward: false,
    requiredFields: ["estimatedAmount"],
    missingFields: ["estimatedAmount"],
    promptFields: [],
    matchedTransition: {
      id: "tr-1",
      nameEn: "Advance",
      nameAr: "تقدم",
    } as EvaluatedWorkflowTransition["matchedTransition"],
    matchedTransitions: [],
    ...overrides,
  };
}

describe("CrmWorkflowTransitionDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resets form values cleanly when switching between records so stale amounts never leak", async () => {
    const { rerender } = render(
      <CrmWorkflowTransitionDialog
        open
        onOpenChange={vi.fn()}
        entityType="deal"
        record={{ id: "deal-1", title: "Deal 1", estimatedAmount: 20000, currencyCode: "USD" }}
        fromStageKey="default.discovery"
        toStageKey="default.qualification"
        evalResult={makeEvalResult()}
        onSubmit={vi.fn()}
      />,
    );

    const amountInputA = document.querySelector(
      'input[name="estimatedAmount"]',
    ) as HTMLInputElement;
    expect(amountInputA.value).toBe("20000");

    rerender(
      <CrmWorkflowTransitionDialog
        open={false}
        onOpenChange={vi.fn()}
        entityType="deal"
        record={{ id: "deal-1", title: "Deal 1", estimatedAmount: 20000, currencyCode: "USD" }}
        fromStageKey="default.discovery"
        toStageKey="default.qualification"
        evalResult={makeEvalResult()}
        onSubmit={vi.fn()}
      />,
    );

    rerender(
      <CrmWorkflowTransitionDialog
        open
        onOpenChange={vi.fn()}
        entityType="deal"
        record={{ id: "deal-2", title: "Deal 2", estimatedAmount: 5500, currencyCode: "SAR" }}
        fromStageKey="default.discovery"
        toStageKey="default.qualification"
        evalResult={makeEvalResult()}
        onSubmit={vi.fn()}
      />,
    );

    await waitFor(() => {
      const amountInputB = document.querySelector(
        'input[name="estimatedAmount"]',
      ) as HTMLInputElement;
      expect(amountInputB.value).toBe("5500");
    });
  });

  it("renders CrmEntitySearchSelect for canonicalContactId/contactId/accountId/ownerUserId and validates discount + custom:* gates", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <CrmWorkflowTransitionDialog
        open
        onOpenChange={vi.fn()}
        entityType="deal"
        record={{ id: "deal-9", title: "Deal 9", estimatedAmount: 15000, currencyCode: "USD" }}
        fromStageKey="default.qualification"
        toStageKey="default.proposal"
        evalResult={makeEvalResult({
          requiresVerifiedContact: true,
          requiredFields: [
            "canonicalContactId",
            "contactId",
            "accountId",
            "ownerUserId",
            "discountPercent",
            "custom:legal_approved",
          ],
          promptFields: ["nextStepSummary"],
        })}
        customFieldsCatalog={[
          { key: "legal_approved", labelEn: "Legal Approved", valueType: "Text", isRequired: true },
        ]}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByTestId("crm-transition-canonical-contact-select")).toBeInTheDocument();
    expect(screen.getByTestId("crm-transition-contact-select")).toBeInTheDocument();
    expect(screen.getByTestId("crm-transition-account-select")).toBeInTheDocument();
    expect(screen.getByTestId("crm-transition-owner-select")).toBeInTheDocument();

    const discountInput = screen.getByTestId("crm-transition-discount-input") as HTMLInputElement;
    fireEvent.change(discountInput, { target: { value: "120" } });
    fireEvent.submit(discountInput.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Discount must be between 0 and 100%")).toBeInTheDocument();
      expect(
        screen.getByText("This custom field is required for this transition"),
      ).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("enforces min 5-char comment and forwards reason + auditNote on non-terminal promptForComment moves", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <CrmWorkflowTransitionDialog
        open
        onOpenChange={vi.fn()}
        entityType="deal"
        record={{ id: "deal-10", title: "Deal 10", estimatedAmount: 25000, currencyCode: "SAR" }}
        fromStageKey="default.negotiation"
        toStageKey="default.proposal"
        evalResult={makeEvalResult({
          requiresFinancialForecast: false,
          requiredFields: [],
          missingFields: [],
          promptForComment: true,
          requiresCloseNotes: false,
        })}
        onSubmit={onSubmit}
      />,
    );

    const reasonBox = document.querySelector("#stage-reason") as HTMLTextAreaElement;
    expect(reasonBox).not.toBeNull();
    fireEvent.change(reasonBox, { target: { value: "ok" } });
    fireEvent.submit(reasonBox.closest("form")!);

    await waitFor(() => {
      expect(
        screen.getByText("Please provide a transition comment of at least 5 characters."),
      ).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(reasonBox, { target: { value: "Approved discount by commercial lead" } });
    fireEvent.submit(reasonBox.closest("form")!);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: "Approved discount by commercial lead",
          auditNote: "Approved discount by commercial lead",
        }),
      );
    });
  });

  it("displays backend submitError inside the dialog and catches thrown errors cleanly without closing", async () => {
    const onOpenChange = vi.fn();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error("Commercial Director approval is required before Negotiation."));

    const { rerender } = render(
      <CrmWorkflowTransitionDialog
        open
        onOpenChange={onOpenChange}
        entityType="deal"
        record={{ id: "deal-11", title: "Deal 11", estimatedAmount: 50000, currencyCode: "SAR" }}
        fromStageKey="default.proposal"
        toStageKey="default.negotiation"
        evalResult={makeEvalResult({
          requiresFinancialForecast: false,
          requiredFields: [],
          missingFields: [],
        })}
        onSubmit={onSubmit}
        submitError="Initial backend conflict notice"
      />,
    );

    expect(screen.getByTestId("crm-transition-submit-error").textContent).toContain(
      "Initial backend conflict notice",
    );

    fireEvent.submit(screen.getByTestId("transition-dialog-submit-btn").closest("form")!);

    await waitFor(() => {
      expect(screen.getByTestId("crm-transition-submit-error").textContent).toContain(
        "Commercial Director approval is required before Negotiation.",
      );
    });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    void rerender;
  });
});
