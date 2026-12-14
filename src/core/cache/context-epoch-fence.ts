/**
 * Context Epoch Fence (`UX-DEC-04`)
 *
 * Maintains a monotonic cache/security-context epoch counter and wraps async query
 * fetches in an `AbortController` + post-settlement epoch check so delayed
 * responses from a prior tenant, actor, impersonation, or permission scope can
 * never populate the active scope's TanStack cache or UI.
 */

let contextCacheEpoch = 0;
const epochListeners = new Set<(epoch: number) => void>();

/** Error thrown when an in-flight request is fenced after a security scope transition. */
export class ContextScopeStaleError extends Error {
  /** Marker identifying cancelled stale-scope fetches for error filters. */
  public readonly isScopeFenceCancelled = true;

  constructor(message: string = "Query cancelled after security context transition") {
    super(message);
    this.name = "ContextScopeStaleError";
  }
}

/** Returns the current monotonic security-context cache epoch. */
export function getContextCacheEpoch(): number {
  return contextCacheEpoch;
}

/** Advances the context epoch synchronously and notifies active request abort listeners. */
export function advanceContextCacheEpoch(): number {
  contextCacheEpoch += 1;
  for (const listener of epochListeners) {
    try {
      listener(contextCacheEpoch);
    } catch {
      // Never allow an individual listener error to block security teardown
    }
  }
  return contextCacheEpoch;
}

/** Subscribes to epoch transitions, returning an unsubscribe handle. */
export function subscribeContextCacheEpoch(listener: (epoch: number) => void): () => void {
  epochListeners.add(listener);
  return () => {
    epochListeners.delete(listener);
  };
}

/** Returns true when the captured epoch or optional AbortSignal has become stale. */
export function isContextEpochStale(capturedEpoch: number, signal?: AbortSignal): boolean {
  return contextCacheEpoch !== capturedEpoch || Boolean(signal?.aborted);
}

/** Throws {@link ContextScopeStaleError} when the security context changed mid-flight. */
export function throwIfContextEpochStale(capturedEpoch: number, signal?: AbortSignal): void {
  if (isContextEpochStale(capturedEpoch, signal)) {
    throw new ContextScopeStaleError();
  }
}

/**
 * Executes an async query fetcher fenced by an explicit epoch and optional external
 * AbortSignal, automatically aborting if the security context changes mid-flight.
 */
export async function runWithContextEpochFence<T>(
  capturedEpoch: number,
  fetcher: (signal: AbortSignal) => Promise<T>,
  externalSignal?: AbortSignal,
): Promise<T> {
  throwIfContextEpochStale(capturedEpoch, externalSignal);

  const controller = new AbortController();
  const abortForEpoch = () => {
    if (!controller.signal.aborted) {
      controller.abort(new ContextScopeStaleError());
    }
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      abortForEpoch();
    } else {
      externalSignal.addEventListener("abort", abortForEpoch, { once: true });
    }
  }

  const unsubscribe = subscribeContextCacheEpoch((nextEpoch) => {
    if (nextEpoch !== capturedEpoch) {
      abortForEpoch();
    }
  });

  try {
    const result = await fetcher(controller.signal);
    throwIfContextEpochStale(capturedEpoch, controller.signal);
    return result;
  } finally {
    unsubscribe();
    if (externalSignal) {
      externalSignal.removeEventListener("abort", abortForEpoch);
    }
  }
}
