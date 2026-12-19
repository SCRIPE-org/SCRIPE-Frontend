/** Router boundaries can receive arbitrary thrown values. Keep diagnostics on genuine errors. */
export function routeError(cause: unknown): Error & { digest?: string } {
  return cause instanceof Error ? cause : new Error("Unexpected route error", { cause });
}
