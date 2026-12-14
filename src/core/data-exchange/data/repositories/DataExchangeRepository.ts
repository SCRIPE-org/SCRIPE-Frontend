import type { PagedResult } from "@core/interfaces/common.interface";
import { downloadBlobFile } from "@core/common/file-download";
import { registerSessionCleanupCallback } from "@core/common/session-cleanup-registry";
import {
  clearEntityDisplayNameCache,
  registerEntityDisplayName,
  registerEntityDisplayNames,
} from "../../presentation/utils/entity-display-names";
import type { IDataExchangeRepository } from "../../domain/interfaces/IDataExchangeRepository";
import type { IDataExchangeService } from "../../domain/interfaces/IDataExchangeService";
import type {
  DataExchangeArtifactKind,
  DataExchangeDescriptorResponseDto,
  DataExchangeDryRunRequestDto,
  DataExchangeDryRunResponseDto,
  DataExchangeEntitySummaryDto,
  DataExchangeExecuteImportRequestDto,
  DataExchangeExecuteImportResponseDto,
  DataExchangeExportRequestDto,
  DataExchangeInspectResponseDto,
  DataExchangeListEntitiesOptions,
  DataExchangeSavedPresetDto,
  DataTransferJobDto,
  DownloadTemplateParams,
  SaveMappingPresetRequestDto,
} from "../../domain/types";
import {
  NEGATIVE_CACHE_TTL_MS,
  POSITIVE_CACHE_TTL_MS,
  extractHttpStatus,
  lookupEntitiesCacheOrThrow,
  resolveArtifactExtension,
  resolveDataExchangeContextKey,
} from "./data-exchange-cache.helpers";
import { coalesceInFlightRequest, type InFlightEntry } from "./in-flight-coalescer";

export type ContextKeyProvider = () => string;

const repositoryRegistry = new Set<DataExchangeRepository>();

/**
 * Clears all active DataExchangeRepository caches and display-name registries across the app.
 */
export function clearAllDataExchangeCaches(): void {
  for (const repo of repositoryRegistry) {
    repo.clearCache();
  }
  clearEntityDisplayNameCache();
}

registerSessionCleanupCallback(clearAllDataExchangeCaches);

/**
 * Repository implementation of {@link IDataExchangeRepository} coordinating DataExchangeService calls
 * and browser file downloads.
 */
export class DataExchangeRepository implements IDataExchangeRepository {
  private readonly descriptorCache = new Map<
    string,
    { data: DataExchangeDescriptorResponseDto; expiresAt: number }
  >();
  private readonly entitiesCache = new Map<
    string,
    { data: DataExchangeEntitySummaryDto[]; expiresAt: number }
  >();
  private readonly entitiesErrorCache = new Map<string, { error: unknown; expiresAt: number }>();
  private readonly entitiesInFlight = new Map<
    string,
    InFlightEntry<DataExchangeEntitySummaryDto[]>
  >();
  private readonly descriptorInFlight = new Map<
    string,
    InFlightEntry<DataExchangeDescriptorResponseDto>
  >();
  private entitiesEpoch = 0;
  private descriptorEpoch = 0;

  constructor(
    private readonly service: IDataExchangeService,
    private readonly contextKeyProvider?: ContextKeyProvider,
  ) {
    repositoryRegistry.add(this);
  }

  private clearContextEntityCache(contextKey: string): void {
    for (const suffix of ["q0", "q1"]) {
      const scopedKey = `${contextKey}:${suffix}`;
      this.entitiesCache.delete(scopedKey);
      this.entitiesErrorCache.delete(scopedKey);
      this.entitiesInFlight.delete(scopedKey);
    }
  }

  private getContextKey(): string {
    return resolveDataExchangeContextKey(this.contextKeyProvider);
  }

  clearCache(entityKey?: string): void {
    this.entitiesEpoch += 1;
    this.descriptorEpoch += 1;
    if (entityKey) {
      const contextKey = this.getContextKey();
      const cacheKey = `${contextKey}:${entityKey.toLowerCase()}`;
      this.descriptorCache.delete(cacheKey);
      this.descriptorInFlight.delete(cacheKey);
      this.clearContextEntityCache(contextKey);
    } else {
      this.descriptorCache.clear();
      this.descriptorInFlight.clear();
      this.entitiesCache.clear();
      this.entitiesErrorCache.clear();
      this.entitiesInFlight.clear();
      clearEntityDisplayNameCache();
    }
  }

  async listEntities(
    signal?: AbortSignal,
    options?: DataExchangeListEntitiesOptions,
  ): Promise<DataExchangeEntitySummaryDto[]> {
    const contextKey = this.getContextKey();
    const includeQuotas = options?.includeQuotas !== false;
    const fullKey = `${contextKey}:q1`;
    const effectiveKey = includeQuotas ? fullKey : `${contextKey}:q0`;
    const hit = lookupEntitiesCacheOrThrow(
      this.entitiesCache,
      this.entitiesErrorCache,
      fullKey,
      effectiveKey,
      includeQuotas,
    );
    if (hit) return hit;

    const coalesceKey =
      !includeQuotas && this.entitiesInFlight.has(fullKey) ? fullKey : effectiveKey;
    const requestQuotas = coalesceKey === fullKey;
    const capturedEpoch = this.entitiesEpoch;

    return coalesceInFlightRequest(
      this.entitiesInFlight,
      coalesceKey,
      signal,
      async (sharedSig) => {
        try {
          const data = requestQuotas
            ? await this.service.listEntities(sharedSig)
            : await this.service.listEntities(sharedSig, { includeQuotas: false });
          if (this.entitiesEpoch === capturedEpoch) {
            this.entitiesCache.set(coalesceKey, {
              data,
              expiresAt: Date.now() + POSITIVE_CACHE_TTL_MS,
            });
            registerEntityDisplayNames(data);
          }
          return data;
        } catch (error) {
          const status = extractHttpStatus(error);
          if (
            this.entitiesEpoch === capturedEpoch &&
            !sharedSig.aborted &&
            (status === 403 || status === 400)
          ) {
            this.entitiesErrorCache.set(coalesceKey, {
              error,
              expiresAt: Date.now() + NEGATIVE_CACHE_TTL_MS,
            });
          }
          throw error;
        }
      },
    );
  }

  async getEntityDescriptor(
    entityKey: string,
    signal?: AbortSignal,
  ): Promise<DataExchangeDescriptorResponseDto> {
    const contextKey = this.getContextKey();
    const cacheKey = `${contextKey}:${entityKey.toLowerCase()}`;
    const now = Date.now();
    const cached = this.descriptorCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }

    const capturedEpoch = this.descriptorEpoch;
    return coalesceInFlightRequest(this.descriptorInFlight, cacheKey, signal, async (sharedSig) => {
      const data = await this.service.getEntityDescriptor(entityKey, sharedSig);
      if (this.descriptorEpoch === capturedEpoch) {
        this.descriptorCache.set(cacheKey, { data, expiresAt: Date.now() + POSITIVE_CACHE_TTL_MS });
        registerEntityDisplayName(data);
      }
      return data;
    });
  }

  async downloadTemplateFile(params: DownloadTemplateParams, signal?: AbortSignal): Promise<void> {
    const blob = await this.service.downloadTemplate(params, signal);
    const ext = params.format ?? "xlsx";
    const safeKey = (params.entityKey || "template").replace(/[^a-zA-Z0-9._-]+/g, "_");
    const prefix = params.multiSheet ? `${safeKey}-migration-template` : `${safeKey}-template`;
    downloadBlobFile(blob, `${prefix}.${ext}`);
  }

  async inspectUpload(
    entityKey: string,
    file: File,
    multiSheet: boolean,
    signal?: AbortSignal,
  ): Promise<DataExchangeInspectResponseDto> {
    return this.service.inspectUpload(entityKey, file, multiSheet, signal);
  }

  async dryRun(
    request: DataExchangeDryRunRequestDto,
    signal?: AbortSignal,
  ): Promise<DataExchangeDryRunResponseDto> {
    return this.service.dryRun(request, signal);
  }

  async executeImport(
    request: DataExchangeExecuteImportRequestDto,
    signal?: AbortSignal,
  ): Promise<DataExchangeExecuteImportResponseDto> {
    const res = await this.service.executeImport(request, signal);
    // Invalidate descriptor and entities caches so updated quota and remaining slots refresh immediately
    this.entitiesEpoch += 1;
    this.clearContextEntityCache(this.getContextKey());
    this.clearCache(request.entityKey);
    if (request.sheetMappings && request.sheetMappings.length > 0) {
      for (const sm of request.sheetMappings) {
        if (sm.entityKey) {
          this.clearCache(sm.entityKey);
        }
      }
    }
    return res;
  }

  async exportToFile(request: DataExchangeExportRequestDto, signal?: AbortSignal): Promise<void> {
    const blob = await this.service.executeExport(request, signal);
    const safeKey = request.entityKey.replace(/[^a-zA-Z0-9._-]+/g, "_");
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlobFile(blob, `${safeKey}-export-${stamp}.${request.format}`);
  }

  async enqueueExport(
    request: DataExchangeExportRequestDto,
    signal?: AbortSignal,
  ): Promise<DataTransferJobDto> {
    return this.service.enqueueExport(request, signal);
  }

  async cancelJob(jobId: string, signal?: AbortSignal): Promise<DataTransferJobDto> {
    return this.service.cancelJob(jobId, signal);
  }

  async listPresets(
    entityKey?: string,
    signal?: AbortSignal,
  ): Promise<DataExchangeSavedPresetDto[]> {
    return this.service.listPresets(entityKey, signal);
  }

  async savePreset(
    request: SaveMappingPresetRequestDto,
    signal?: AbortSignal,
  ): Promise<DataExchangeSavedPresetDto> {
    return this.service.savePreset(request, signal);
  }

  async deletePreset(id: string, signal?: AbortSignal): Promise<void> {
    return this.service.deletePreset(id, signal);
  }

  async listJobs(
    page: number,
    pageSize: number,
    entityKey?: string,
    signal?: AbortSignal,
  ): Promise<PagedResult<DataTransferJobDto>> {
    return this.service.listJobs(page, pageSize, entityKey, signal);
  }

  async getJob(jobId: string, signal?: AbortSignal): Promise<DataTransferJobDto> {
    return this.service.getJob(jobId, signal);
  }

  async downloadArtifactFile(
    jobId: string,
    artifactKind: DataExchangeArtifactKind,
    suggestedName?: string,
    signal?: AbortSignal,
  ): Promise<void> {
    const blob = await this.service.downloadArtifact(jobId, artifactKind, signal);
    const ext = resolveArtifactExtension(blob, artifactKind);
    const fallbackName =
      suggestedName ?? `data-exchange-${artifactKind}-${jobId.slice(0, 8)}.${ext}`;
    downloadBlobFile(blob, fallbackName);
  }
}
