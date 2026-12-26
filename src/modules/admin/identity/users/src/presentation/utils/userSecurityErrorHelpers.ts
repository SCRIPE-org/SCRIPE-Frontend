export type SetupEmailFailureKind = "cooldown" | "delivery" | "other";

/**
 * Classifies resend-setup-email errors into cooldown/rate-limit vs delivery failure
 * vs generic errors so ViewModels can surface actionable toast titles.
 */
export function classifySetupEmailError(err: Error): SetupEmailFailureKind {
  const typedErr = err as Error & { code?: string; status?: number; statusCode?: number };
  const errCode = (typedErr.code ?? "").toUpperCase();
  const errStatus = typedErr.status ?? typedErr.statusCode;

  if (
    errCode === "RATE_LIMIT_EXCEEDED" ||
    errStatus === 429 ||
    /wait\s+\d+\s+seconds|maximum resend limit|cooldown|rate[\s_-]?limit/i.test(err.message)
  ) {
    return "cooldown";
  }

  if (
    errCode === "SERVICE_UNAVAILABLE" ||
    errStatus === 503 ||
    /delivery|dispatch|unavailable|smtp|email.*fail/i.test(err.message)
  ) {
    return "delivery";
  }

  return "other";
}
