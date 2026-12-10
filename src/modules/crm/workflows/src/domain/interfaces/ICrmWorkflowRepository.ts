import type { CrmWorkflowEntity } from "../entities/CrmWorkflowEntity";
import type {
  CrmPipelineAccessEntry,
  UpdateDefaultPipelineInput,
  UpsertPipelineAccessInput,
} from "../models/crm-workflow.types";

/** Repository contract mediating relational CRM pipeline domain entities. */
export interface ICrmWorkflowRepository {
  getDefaultPipeline(): Promise<CrmWorkflowEntity>;
  updateDefaultPipeline(input: UpdateDefaultPipelineInput): Promise<CrmWorkflowEntity>;
  getPipelines(entityType?: string): Promise<CrmWorkflowEntity[]>;
  getPipelineTemplates?(): Promise<CrmWorkflowEntity[]>;
  savePipeline(
    pipelineId: string,
    input: UpdateDefaultPipelineInput & { entityType?: string; isActive?: boolean },
  ): Promise<CrmWorkflowEntity>;
  activatePipeline(pipelineId: string): Promise<CrmWorkflowEntity>;
  deletePipeline(pipelineId: string): Promise<boolean>;
  replacePipelineStage(
    pipelineId: string,
    stageKeyToRemove: string,
    replacementStageKey: string,
  ): Promise<{ migratedRecordCount: number }>;
  getPipelineAccess(pipelineId: string): Promise<CrmPipelineAccessEntry[]>;
  upsertPipelineAccess(
    pipelineId: string,
    input: UpsertPipelineAccessInput,
  ): Promise<CrmPipelineAccessEntry>;
  revokePipelineAccess(pipelineId: string, accessEntryId: string): Promise<boolean>;
}
