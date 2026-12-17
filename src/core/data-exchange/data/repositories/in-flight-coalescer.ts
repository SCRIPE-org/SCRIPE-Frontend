/**
 * Ref-counted in-flight request coalescing helper for repository read methods.
 * Deduplicates concurrent fetches by key and aborts the shared transport request
 * only when every joined caller has aborted.
 */
export interface InFlightEntry<T> {
  readonly controller: AbortController;
  activeWaiters: number;
  readonly promise: Promise<T>;
}

function createAbortError(reason?: unknown): Error {
  if (reason instanceof Error) return reason;
  if (typeof DOMException !== "undefined") {
    return new DOMException(typeof reason === "string" ? reason : "Aborted", "AbortError");
  }
  const err = new Error(typeof reason === "string" ? reason : "Aborted");
  err.name = "AbortError";
  return err;
}

/**
 * Joins or starts a shared async fetch for `key`, cleanly isolating per-caller aborts.
 */
export function coalesceInFlightRequest<T>(
  inFlightMap: Map<string, InFlightEntry<T>>,
  key: string,
  callerSignal: AbortSignal | undefined,
  execute: (sharedSignal: AbortSignal) => Promise<T>,
): Promise<T> {
  const existing = inFlightMap.get(key);
  if (!existing && callerSignal?.aborted) {
    // Preserve direct pass-through when a sole call begins already aborted
    const abortedController = new AbortController();
    abortedController.abort(callerSignal.reason);
    return execute(abortedController.signal);
  }

  let entry = existing;
  if (!entry) {
    const controller = new AbortController();
    const created: {
      controller: AbortController;
      activeWaiters: number;
      promise: Promise<T>;
    } = {
      controller,
      activeWaiters: 0,
      promise: Promise.resolve() as unknown as Promise<T>,
    };
    const promise = execute(controller.signal).finally(() => {
      if (inFlightMap.get(key) === created) {
        inFlightMap.delete(key);
      }
    });
    // Suppress unhandled rejection when all awaiting callers abort prior to transport rejection
    promise.catch(() => {});
    created.promise = promise;
    inFlightMap.set(key, created);
    entry = created;
  }

  if (callerSignal?.aborted) {
    return Promise.reject(createAbortError(callerSignal.reason));
  }

  const target = entry;
  target.activeWaiters += 1;

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      if (callerSignal) {
        callerSignal.removeEventListener("abort", onAbort);
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      target.activeWaiters = Math.max(0, target.activeWaiters - 1);
      if (target.activeWaiters === 0) {
        if (inFlightMap.get(key) === target) {
          inFlightMap.delete(key);
        }
        target.controller.abort(callerSignal?.reason);
      }
      reject(createAbortError(callerSignal?.reason));
    };

    if (callerSignal) {
      callerSignal.addEventListener("abort", onAbort, { once: true });
    }

    target.promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        cleanup();
        target.activeWaiters = Math.max(0, target.activeWaiters - 1);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        target.activeWaiters = Math.max(0, target.activeWaiters - 1);
        reject(err);
      },
    );
  });
}
