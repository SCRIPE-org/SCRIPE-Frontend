import type {
  RawPipelineAccessEntryDto,
  RawPipelineDefinitionDto,
  RawReplaceStageResultDto,
} from "../../data/models/WorkflowModel";
import type {
  UpdateDefaultPipelineInput,
  UpsertPipelineAccessInput,
} from "../models/crm-workflow.types";

/** HTTP service contract for relational CRM pipelines & workflow studio persistence. */
export interface ICrmWorkflowService {
  getDefaultPipeline(): Promise<RawPipelineDefinitionDto>;
  updateDefaultPipeline(input: UpdateDefaultPipelineInput): Promise<RawPipelineDefinitionDto>;
  getPipelines(entityType?: string): Promise<RawPipelineDefinitionDto[]>;
  getPipelineTemplates(): Promise<RawPipelineDefinitionDto[]>;
  savePipeline(
    pipelineId: string,
    input: UpdateDefaultPipelineInput & { entityType?: string; isActive?: boolean },
  ): Promise<RawPipelineDefinitionDto>;
  activatePipeline(pipelineId: string): Promise<RawPipelineDefinitionDto>;
  deletePipeline(pipelineId: string): Promise<boolean>;
  replacePipelineStage(
    pipelineId: string,
    stageKeyToRemove: string,
    replacementStageKey: string,
  ): Promise<RawReplaceStageResultDto>;
  getPipelineAccess(pipelineId: string): Promise<RawPipelineAccessEntryDto[]>;
  upsertPipelineAccess(
    pipelineId: string,
    input: UpsertPipelineAccessInput,
  ): Promise<RawPipelineAccessEntryDto>;
  revokePipelineAccess(pipelineId: string, accessEntryId: string): Promise<boolean>;
}
