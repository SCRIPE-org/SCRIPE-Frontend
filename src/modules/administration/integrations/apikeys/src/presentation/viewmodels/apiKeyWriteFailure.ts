// Metadata and retirement writes only. Issuance must distinguish non-replayable secrets.
export function apiKeyWriteFailure(cause: unknown) {
  const status =
    typeof cause === "object" && cause !== null && "status" in cause ? cause.status : undefined;
  if (status === 409)
    return {
      title: "apikeys.error.conflict",
      recovery: "apikeys.error.reviewCurrent",
      readBack: true,
    } as const;
  if (typeof status === "number" && [400, 401, 403, 404, 422].includes(status))
    return {
      title: "apikeys.error.rejected",
      recovery: "apikeys.error.checkAccess",
      readBack: false,
    } as const;
  return {
    title: "apikeys.error.unconfirmed",
    recovery: "apikeys.error.checkResult",
    readBack: true,
  } as const;
}
