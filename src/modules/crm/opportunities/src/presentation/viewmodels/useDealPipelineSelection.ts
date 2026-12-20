"use client";

import { useEffect, useState } from "react";
import { useCrmWorkflowsStore } from "@modules/crm/types";

/** Apply the preferred pipeline once after deal workflows load, then respect manual changes. */
export function useDealPipelineSelection(effectivePipelineCode?: string | null) {
  const workflows = useCrmWorkflowsStore((s) => s.workflows);
  const activeDealWorkflowId = useCrmWorkflowsStore((s) => s.activeDealWorkflowId);
  const setActiveWorkflow = useCrmWorkflowsStore((s) => s.setActiveWorkflow);
  const dealWorkflows = workflows.filter((w) => w.entityType === "deal");
  const [appliedDefaultPipeline, setAppliedDefaultPipeline] = useState(false);

  useEffect(() => {
    if (appliedDefaultPipeline || !effectivePipelineCode || dealWorkflows.length === 0) return;
    const match = dealWorkflows.find(
      (wf) =>
        wf.code?.toLowerCase() === effectivePipelineCode.toLowerCase() ||
        wf.id.toLowerCase() === effectivePipelineCode.toLowerCase(),
    );
    if (match && match.id !== activeDealWorkflowId) {
      setActiveWorkflow("deal", match.id);
    }
    setAppliedDefaultPipeline(true);
  }, [
    appliedDefaultPipeline,
    effectivePipelineCode,
    dealWorkflows,
    activeDealWorkflowId,
    setActiveWorkflow,
  ]);

  const activeDealWorkflow = dealWorkflows.find((w) => w.id === activeDealWorkflowId);
  return { activeDealWorkflow, activeDealWorkflowId, dealWorkflows, setActiveWorkflow };
}
