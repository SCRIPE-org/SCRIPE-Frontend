"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCoreContainer } from "@core/di";
import type { IApiService } from "@core/interfaces/api.interface";
import { downloadBlobFile } from "@core/common/file-download";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { DataTransferJobDto, DataTransferJobStatus } from "@core/data-exchange/domain/types";
import {
  REPORT_ENDPOINTS,
  type CanonicalReportFormat,
  type ReportExportPhase,
  type ReportExportProgress,
  type ReportExportRequest,
} from "./types";

const DEFAULT_POLL_INTERVAL_MS = 1000;
const MAX_TRANSIENT_POLL_ERRORS = 4;

interface QueuedReportPayload {
  jobId?: string;
  id?: string;
  status?: DataTransferJobStatus;
  totalRows?: number;
  processedRows?: number;
  progressPercent?: number;
  data?: QueuedReportPayload;
}

/** Options configuring {@link useReportExport}. */
export interface UseReportExportOptions {
  /** Override async job polling interval in milliseconds (default: 1000). */
  pollIntervalMs?: number;
  /** Optional callback invoked after synchronous or async artifact download completes. */
  onSuccess?: (result: { mode: "sync" | "async"; filename: string; jobId?: string }) => void;
  /** Optional callback invoked when report generation or polling fails. */
  onError?: (message: string) => void;
}

/** Public controller interface returned by {@link useReportExport}. */
export interface UseReportExportReturn {
  startExport: (request: ReportExportRequest) => Promise<void>;
  cancelExport: () => Promise<void>;
  reset: () => void;
  phase: ReportExportPhase;
  isExporting: boolean;
  progress: ReportExportProgress | null;
  error: string | null;
  lastFilename: string | null;
}

function getApiService(): IApiService {
  return getCoreContainer().apiService;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function sanitizeFilenamePrefix(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned || "report";
}

function buildFallbackFilename(
  reportKey: string,
  format: CanonicalReportFormat,
  filenamePrefix?: string,
): string {
  const prefix = sanitizeFilenamePrefix(filenamePrefix ?? reportKey);
  const dateStamp = new Date().toISOString().slice(0, 10);
  return `${prefix}-${dateStamp}.${format}`;
}

function isAbortLikeError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { name?: unknown; code?: unknown };
  return (
    candidate.name === "AbortError" ||
    candidate.name === "CanceledError" ||
    candidate.code === "ERR_CANCELED"
  );
}

function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === "number") return record.status;
  if (typeof record.statusCode === "number") return record.statusCode;
  const response = record.response as Record<string, unknown> | undefined;
  if (response && typeof response.status === "number") return response.status;
  return undefined;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== "object") {
    return typeof err === "string" && err.trim() ? err : fallback;
  }
  const record = err as {
    message?: unknown;
    details?: { message?: unknown; title?: unknown };
    response?: { data?: { message?: unknown; title?: unknown } };
  };
  const candidates = [
    record.response?.data?.message,
    record.response?.data?.title,
    record.details?.message,
    record.details?.title,
    record.message,
  ];
  for (const item of candidates) {
    if (typeof item === "string" && item.trim()) {
      return item;
    }
  }
  return fallback;
}

async function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === "function") {
    return blob.text();
  }
  if (typeof Response !== "undefined") {
    return new Response(blob).text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read blob text"));
    reader.readAsText(blob);
  });
}

function isJsonBlobResponse(contentType: string | undefined, blob: Blob): boolean {
  const normalized = (contentType || blob?.type || "").toLowerCase();
  return normalized.includes("application/json") || normalized.includes("+json");
}

function computeProgressPercent(job: {
  totalRows?: number;
  processedRows?: number;
  progressPercent?: number;
}): number {
  if (typeof job.progressPercent === "number" && Number.isFinite(job.progressPercent)) {
    if (job.progressPercent > 0 || !job.totalRows) {
      return Math.min(100, Math.max(0, Math.round(job.progressPercent)));
    }
  }
  const total = job.totalRows ?? 0;
  const processed = job.processedRows ?? 0;
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((processed / total) * 100)));
}

/**
 * Coordinates canonical report generation via `/api/v1/reports/generate`,
 * supporting synchronous binary Blob downloads as well as automatic HTTP 202
 * async job polling (`/api/v1/data-transfer/jobs/{id}`) and download
 * (`/api/v1/reports/jobs/{id}/download`) with `AbortController` cancellation.
 */
export function useReportExport(options: UseReportExportOptions = {}): UseReportExportReturn {
  const { pollIntervalMs = DEFAULT_POLL_INTERVAL_MS, onSuccess, onError } = options;
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useEnhancedToast();

  const [phase, setPhase] = useState<ReportExportPhase>("idle");
  const [progress, setProgress] = useState<ReportExportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastFilename, setLastFilename] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const tRef = useRef(t);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const toastSuccessRef = useRef(toastSuccess);
  const toastErrorRef = useRef(toastError);
  const toastInfoRef = useRef(toastInfo);

  useEffect(() => {
    tRef.current = t;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    toastSuccessRef.current = toastSuccess;
    toastErrorRef.current = toastError;
    toastInfoRef.current = toastInfo;
  }, [t, onSuccess, onError, toastSuccess, toastError, toastInfo]);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearPollTimer();
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [clearPollTimer]);

  const delayWithAbort = useCallback(
    (ms: number, signal: AbortSignal) =>
      new Promise<void>((resolve, reject) => {
        if (signal.aborted) {
          reject(new DOMException("Aborted", "AbortError"));
          return;
        }
        const onAbort = () => {
          clearPollTimer();
          signal.removeEventListener("abort", onAbort);
          reject(new DOMException("Aborted", "AbortError"));
        };
        signal.addEventListener("abort", onAbort, { once: true });
        pollTimerRef.current = setTimeout(() => {
          pollTimerRef.current = null;
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, ms);
      }),
    [clearPollTimer],
  );

  const reset = useCallback(() => {
    clearPollTimer();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    activeJobIdRef.current = null;
    if (mountedRef.current) {
      setPhase("idle");
      setProgress(null);
      setError(null);
    }
  }, [clearPollTimer]);

  const cancelExport = useCallback(async () => {
    const jobIdToCancel = activeJobIdRef.current;
    activeJobIdRef.current = null;
    clearPollTimer();
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    if (mountedRef.current) {
      setPhase("cancelled");
    }

    if (jobIdToCancel) {
      const apiService = getApiService();
      if (typeof apiService.post === "function") {
        await apiService
          .post(REPORT_ENDPOINTS.JOB_CANCEL(jobIdToCancel), {})
          .catch(() => undefined);
      }
    }

    if (mountedRef.current) {
      toastInfoRef.current({
        title: tRef.current("dataExchange.reportDialog.cancelledToastTitle"),
        description: tRef.current("dataExchange.reportDialog.cancelledToastDesc"),
      });
    }
  }, [clearPollTimer]);

  const startExport = useCallback(
    async (request: ReportExportRequest) => {
      clearPollTimer();
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      activeJobIdRef.current = null;

      if (mountedRef.current) {
        setPhase("submitting");
        setError(null);
        setProgress(null);
      }

      const apiService = getApiService();
      const fallbackFilename = buildFallbackFilename(
        request.reportKey,
        request.format,
        request.filenamePrefix,
      );

      const payload: Record<string, unknown> = {
        reportKey: request.reportKey,
        format: request.format,
        locale: request.locale,
      };
      if (request.format === "pdf" && request.orientation) {
        payload.orientation = request.orientation;
      }
      if (request.dateFrom) payload.dateFrom = request.dateFrom;
      if (request.dateTo) payload.dateTo = request.dateTo;
      if (request.search) payload.search = request.search;
      if (request.filters && Object.keys(request.filters).length > 0) {
        payload.filters = request.filters;
      }

      try {
        const result = await apiService.postBlobWithMeta(REPORT_ENDPOINTS.GENERATE, payload, {
          signal: controller.signal,
          idempotencyKey: createIdempotencyKey(),
        });

        if (controller.signal.aborted || !mountedRef.current) return;

        // Synchronous binary artifact returned directly (HTTP 200)
        if (!isJsonBlobResponse(result.contentType, result.blob)) {
          const resolvedName = result.filename ?? fallbackFilename;
          downloadBlobFile(result.blob, resolvedName);
          if (mountedRef.current) {
            setLastFilename(resolvedName);
            setPhase("completed");
            toastSuccessRef.current({
              title: tRef.current("dataExchange.reportDialog.successToastTitle"),
              description: tRef.current("dataExchange.reportDialog.successToastDesc", {
                filename: resolvedName,
              }),
            });
            onSuccessRef.current?.({ mode: "sync", filename: resolvedName });
          }
          return;
        }

        // Async queued response (HTTP 202 Accepted JSON payload)
        const rawJson = await readBlobAsText(result.blob);
        const parsedRoot = JSON.parse(rawJson) as QueuedReportPayload;
        const queued = parsedRoot?.data ?? parsedRoot;
        const jobId = queued?.jobId ?? queued?.id;

        if (!jobId || typeof jobId !== "string") {
          throw new Error(tRef.current("dataExchange.reportDialog.errors.invalidJobResponse"));
        }

        activeJobIdRef.current = jobId;
        const initialProgress: ReportExportProgress = {
          jobId,
          status: queued.status ?? "Queued",
          totalRows: queued.totalRows ?? 0,
          processedRows: queued.processedRows ?? 0,
          progressPercent: computeProgressPercent(queued),
        };

        if (mountedRef.current) {
          setProgress(initialProgress);
          setPhase("polling");
          toastInfoRef.current({
            id: `rpt-queued-${jobId}`,
            title: tRef.current("dataExchange.reportDialog.queuedToastTitle"),
            description: tRef.current("dataExchange.reportDialog.queuedToastDesc"),
          });
        }

        let transientErrors = 0;

        while (!controller.signal.aborted && mountedRef.current) {
          await delayWithAbort(pollIntervalMs, controller.signal);
          if (controller.signal.aborted || !mountedRef.current) return;

          let job: DataTransferJobDto;
          try {
            job = await apiService.get<DataTransferJobDto>(
              REPORT_ENDPOINTS.JOB_STATUS(jobId),
              undefined,
              controller.signal,
            );
            transientErrors = 0;
          } catch (pollErr) {
            if (controller.signal.aborted || isAbortLikeError(pollErr)) {
              return;
            }
            const status = extractHttpStatus(pollErr);
            const isFatal = status === 401 || status === 403 || status === 404 || status === 422;
            transientErrors += 1;
            if (isFatal || transientErrors >= MAX_TRANSIENT_POLL_ERRORS) {
              throw new Error(
                extractErrorMessage(
                  pollErr,
                  tRef.current("dataExchange.reportDialog.errors.pollingFailed"),
                ),
              );
            }
            continue;
          }

          if (controller.signal.aborted || !mountedRef.current) return;

          const nextProgress: ReportExportProgress = {
            jobId,
            status: job.status,
            totalRows: job.totalRows ?? 0,
            processedRows: job.processedRows ?? 0,
            progressPercent: computeProgressPercent(job),
          };
          setProgress(nextProgress);

          if (job.status === "Completed" || job.status === "CompletedWithErrors") {
            setPhase("downloading");
            const downloadResult = await apiService.getBlobWithMeta(
              REPORT_ENDPOINTS.JOB_DOWNLOAD(jobId),
              { signal: controller.signal },
            );
            if (controller.signal.aborted || !mountedRef.current) return;

            const resolvedName = downloadResult.filename ?? fallbackFilename;
            downloadBlobFile(downloadResult.blob, resolvedName);
            activeJobIdRef.current = null;
            setLastFilename(resolvedName);
            setPhase("completed");

            toastSuccessRef.current({
              id: `rpt-done-${jobId}`,
              title: tRef.current("dataExchange.reportDialog.successToastTitle"),
              description: tRef.current("dataExchange.reportDialog.successToastDesc", {
                filename: resolvedName,
              }),
            });
            onSuccessRef.current?.({ mode: "async", filename: resolvedName, jobId });
            return;
          }

          if (job.status === "Failed") {
            activeJobIdRef.current = null;
            throw new Error(
              job.errorSummary || tRef.current("dataExchange.reportDialog.errors.generationFailed"),
            );
          }

          if (job.status === "Cancelled") {
            activeJobIdRef.current = null;
            setPhase("cancelled");
            toastInfoRef.current({
              title: tRef.current("dataExchange.reportDialog.cancelledToastTitle"),
              description: tRef.current("dataExchange.reportDialog.cancelledToastDesc"),
            });
            return;
          }
        }
      } catch (err) {
        if (err instanceof DownloadInterceptedError) {
          activeJobIdRef.current = null;
          if (mountedRef.current) {
            setPhase("completed");
          }
          return;
        }
        if (controller.signal.aborted || isAbortLikeError(err)) {
          if (mountedRef.current) {
            setPhase("cancelled");
          }
          return;
        }
        activeJobIdRef.current = null;
        const message = extractErrorMessage(
          err,
          tRef.current("dataExchange.reportDialog.errors.generationFailed"),
        );
        if (mountedRef.current) {
          setError(message);
          setPhase("error");
          toastErrorRef.current({
            title: tRef.current("dataExchange.reportDialog.errors.generationFailed"),
            description: message,
          });
          onErrorRef.current?.(message);
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    [clearPollTimer, delayWithAbort, pollIntervalMs],
  );

  const isExporting = phase === "submitting" || phase === "polling" || phase === "downloading";

  return {
    startExport,
    cancelExport,
    reset,
    phase,
    isExporting,
    progress,
    error,
    lastFilename,
  };
}
