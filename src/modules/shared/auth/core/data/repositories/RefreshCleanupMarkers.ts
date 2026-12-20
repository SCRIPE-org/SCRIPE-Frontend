import {
  getLastRefreshOutcome,
  getSessionAuthGeneration,
} from "@core/auth/session-refresh-coordinator";

type CleanupMarker = {
  authGen: number;
  kind: "superseded" | "transient";
  expiryTimer?: ReturnType<typeof setTimeout>;
};
/** One queue per repository instance. Each failed refresh may suppress one immediate adapter cleanup. */
export class RefreshCleanupMarkers {
  private entries: CleanupMarker[] = [];
  private retain(predicate: (entry: CleanupMarker) => boolean) {
    const kept: CleanupMarker[] = [];
    for (const entry of this.entries) {
      if (predicate(entry)) kept.push(entry);
      else if (entry.expiryTimer !== undefined) clearTimeout(entry.expiryTimer);
    }
    this.entries = kept;
  }
  clear() {
    this.retain(() => false);
  }
  enqueue(kind: CleanupMarker["kind"], skip?: boolean) {
    if (skip) return;
    const authGen = getSessionAuthGeneration();
    this.retain((entry) => entry.authGen === authGen);
    const entry: CleanupMarker = { authGen, kind };
    // Expire unconsumed adapter markers at the next macrotask turn so direct callers inspecting
    // Result.err without calling clearTokens() never strand a suppression marker.
    const timer = setTimeout(() => {
      const idx = this.entries.indexOf(entry);
      if (idx !== -1) {
        this.entries.splice(idx, 1);
      }
    }, 0);
    (timer as { unref?: () => void }).unref?.();
    entry.expiryTimer = timer;
    this.entries.push(entry);
  }

  clearTransient() {
    const authGen = getSessionAuthGeneration();
    this.retain((entry) => entry.authGen === authGen && entry.kind === "superseded");
  }
  consume(force = false): boolean {
    const authGen = getSessionAuthGeneration();
    this.retain((entry) => entry.authGen === authGen);
    const first = this.entries[0];
    if (
      force ||
      !first ||
      (first.kind !== "superseded" && getLastRefreshOutcome()?.kind === "terminal_revoked")
    ) {
      this.clear();
      return false;
    }
    this.entries.shift();
    if (first.expiryTimer !== undefined) clearTimeout(first.expiryTimer);
    return true;
  }
}
