import type { WebhookTestResult } from "../domain/entities/Webhook";

// Only translate known service outcomes. Never render an exception or endpoint URL as UI copy.
export function webhookTestFailureKey(result: WebhookTestResult) {
  if (result.statusCode > 0) return "webhooks.testHttpStatus";
  switch (result.errorMessage) {
    case "URL blocked: private/internal addresses are not allowed.":
      return "webhooks.testBlocked";
    case "Signing secret unavailable or failed custody verification.":
      return "webhooks.testSigning";
    case "Host webhook environment configuration is invalid.":
    case "Webhook environment does not match this host environment.":
      return "webhooks.testEnvironment";
    default:
      return result.errorMessage?.startsWith("Request timed out (")
        ? "webhooks.testTimeout"
        : "webhooks.testUnreachable";
  }
}
