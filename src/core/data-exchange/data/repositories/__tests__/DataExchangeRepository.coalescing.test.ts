import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataExchangeRepository, clearAllDataExchangeCaches } from "../DataExchangeRepository";
import type { IDataExchangeService } from "../../../domain/interfaces/IDataExchangeService";
import type {
  DataExchangeDescriptorResponseDto,
  DataExchangeEntitySummaryDto,
} from "../../../domain/types";

function createMockService(): IDataExchangeService {
  return {
    listEntities: vi.fn(),
    getEntityDescriptor: vi.fn(),
    downloadTemplate: vi.fn(),
    inspectUpload: vi.fn(),
    dryRun: vi.fn(),
    executeImport: vi.fn(),
    executeExport: vi.fn(),
    enqueueExport: vi.fn(),
    cancelJob: vi.fn(),
    listPresets: vi.fn(),
    savePreset: vi.fn(),
    deletePreset: vi.fn(),
    listJobs: vi.fn(),
    getJob: vi.fn(),
    downloadArtifact: vi.fn(),
  };
}

function makeEntity(key: string): DataExchangeEntitySummaryDto {
  return {
    entityKey: key,
    owningModule: "CRM",
    displayNameEn: key,
    displayNameAr: key,
    descriptionEn: key,
    descriptionAr: key,
    supportsBulkAutoCreateLookup: false,
    supportsIdentityOnboardingModes: false,
    parentEntityKeys: [],
    canImport: true,
    canExport: true,
    isImportFeatureEnabled: true,
    isExportFeatureEnabled: true,
    supportedModes: ["Upsert"],
  };
}

function makeDescriptor(key: string): DataExchangeDescriptorResponseDto {
  return {
    descriptor: {
      entityKey: key,
      owningModule: "CRM",
      displayNameEn: key,
      displayNameAr: key,
      descriptionEn: key,
      descriptionAr: key,
      requiredFeatureKey: "DataTransfer.Import",
      moduleImportFeatureKey: "CRM.Access",
      requiredImportPermission: "datatransfer.jobs.manage",
      requiredExportPermission: "datatransfer.jobs.manage",
      requiredCreatePermission: "crm.leads.create",
      requiredUpdatePermission: "crm.leads.update",
      requiredViewPermission: "crm.leads.view",
      supportsBulkAutoCreateLookup: false,
      supportsIdentityOnboardingModes: false,
      parentEntityKeys: [],
      supportedModes: ["Upsert"],
      columns: [],
    },
    isQuotaEnforced: false,
    isImportFeatureEnabled: true,
    isExportFeatureEnabled: true,
    canImport: true,
    canExport: true,
    restrictedFieldKeys: [],
  };
}

describe("DataExchangeRepository in-flight coalescing & includeQuotas caching", () => {
  let service: IDataExchangeService;
  let repo: DataExchangeRepository;

  beforeEach(() => {
    clearAllDataExchangeCaches();
    service = createMockService();
    repo = new DataExchangeRepository(service, () => "tenant-alpha:user-1");
  });

  afterEach(() => {
    clearAllDataExchangeCaches();
    vi.restoreAllMocks();
  });

  it("coalesces concurrent listEntities calls and preserves shared fetch when only one caller aborts", async () => {
    let resolveEntities!: (v: DataExchangeEntitySummaryDto[]) => void;
    let capturedSignal: AbortSignal | undefined;
    vi.mocked(service.listEntities).mockImplementation(
      (sig) =>
        new Promise((resolve) => {
          capturedSignal = sig;
          resolveEntities = resolve;
        }),
    );

    const ctrlA = new AbortController();
    const ctrlB = new AbortController();
    const callA = repo.listEntities(ctrlA.signal, { includeQuotas: false });
    const callB = repo.listEntities(ctrlB.signal, { includeQuotas: false });

    expect(service.listEntities).toHaveBeenCalledTimes(1);
    expect(service.listEntities).toHaveBeenCalledWith(expect.any(AbortSignal), {
      includeQuotas: false,
    });

    ctrlA.abort();
    await expect(callA).rejects.toMatchObject({ name: "AbortError" });
    expect(capturedSignal?.aborted).toBe(false);

    const payload = [makeEntity("crm.lead")];
    resolveEntities(payload);
    await expect(callB).resolves.toEqual(payload);

    let resolveDesc!: (v: DataExchangeDescriptorResponseDto) => void;
    vi.mocked(service.getEntityDescriptor).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveDesc = resolve;
        }),
    );
    const d1 = repo.getEntityDescriptor("crm.lead");
    const d2 = repo.getEntityDescriptor("crm.lead");
    expect(service.getEntityDescriptor).toHaveBeenCalledTimes(1);
    const desc = makeDescriptor("crm.lead");
    resolveDesc(desc);
    await expect(Promise.all([d1, d2])).resolves.toEqual([desc, desc]);
  });

  it("aborts shared listEntities and getEntityDescriptor transport requests only when all callers abort", async () => {
    const signals: (AbortSignal | undefined)[] = [];
    vi.mocked(service.listEntities).mockImplementation(
      (sig) =>
        new Promise((_res, rej) => {
          signals.push(sig);
          sig?.addEventListener("abort", () => rej(new DOMException("Aborted", "AbortError")));
        }),
    );
    vi.mocked(service.getEntityDescriptor).mockImplementation(
      (_k, sig) =>
        new Promise((_res, rej) => {
          signals.push(sig);
          sig?.addEventListener("abort", () => rej(new DOMException("Aborted", "AbortError")));
        }),
    );

    const l1 = new AbortController();
    const l2 = new AbortController();
    const p1 = repo.listEntities(l1.signal);
    const p2 = repo.listEntities(l2.signal);
    l1.abort();
    await expect(p1).rejects.toMatchObject({ name: "AbortError" });
    expect(signals[0]?.aborted).toBe(false);
    l2.abort();
    await expect(p2).rejects.toMatchObject({ name: "AbortError" });
    expect(signals[0]?.aborted).toBe(true);

    const d1 = new AbortController();
    const d2 = new AbortController();
    const dp1 = repo.getEntityDescriptor("crm.lead", d1.signal);
    const dp2 = repo.getEntityDescriptor("crm.lead", d2.signal);
    expect(service.getEntityDescriptor).toHaveBeenCalledTimes(1);
    d1.abort();
    await expect(dp1).rejects.toMatchObject({ name: "AbortError" });
    expect(signals[1]?.aborted).toBe(false);
    d2.abort();
    await expect(dp2).rejects.toMatchObject({ name: "AbortError" });
    expect(signals[1]?.aborted).toBe(true);
  });

  it("isolates q=0 vs q=1 caches while satisfying slim requests from warm full-quota cache", async () => {
    const slimRows = [makeEntity("crm.lead")];
    const fullRows = [{ ...makeEntity("crm.lead"), canImport: false }];
    vi.mocked(service.listEntities).mockResolvedValueOnce(slimRows).mockResolvedValueOnce(fullRows);

    await expect(repo.listEntities(undefined, { includeQuotas: false })).resolves.toEqual(slimRows);
    await expect(repo.listEntities()).resolves.toEqual(fullRows);
    expect(service.listEntities).toHaveBeenCalledTimes(2);

    // Warm q=1 cache satisfies subsequent slim request with zero extra transport calls
    await expect(repo.listEntities(undefined, { includeQuotas: false })).resolves.toEqual(fullRows);
    expect(service.listEntities).toHaveBeenCalledTimes(2);
  });
});
