/**
 * Pure TypeScript generators for SCRIPE CONNECT webhook signature verification snippets.
 *
 * Strictly enforces the 5-point OWASP + dual-signature contract across every snippet:
 * 1. Raw unparsed request bytes/body (never re-serialized JSON).
 * 2. Real headers `X-Webhook-Signature` and `X-Webhook-Timestamp` only.
 * 3. Replay-window check (`<= 300s` clock drift).
 * 4. `HMAC-SHA256(SCRIPE_WEBHOOK_SECRET, "${timestamp}.${rawBody}")` via env var only.
 * 5. Constant-time comparison iterating comma-separated dual signatures.
 */
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  extractSafeWebhookHost,
} from "../domain/entities/WebhookMetadata";
import {
  buildCurlSnippet,
  buildGoSnippet,
  buildPythonSnippet,
} from "./webhookVerificationRuntimeSnippets";
import {
  buildJavaSnippet,
  buildPhpSnippet,
  buildRubySnippet,
  buildRustSnippet,
} from "./webhookVerificationExtendedSnippets";

export const WEBHOOK_VERIFICATION_ENV_VAR = "SCRIPE_WEBHOOK_SECRET";
export const WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET = "REPLACE_WITH_YOUR_SCRIPE_WEBHOOK_SECRET";
export const WEBHOOK_REPLAY_WINDOW_SECONDS = 300;
export const WEBHOOK_MAX_PAYLOAD_BYTES = 65536;

export const WEBHOOK_VERIFICATION_TABS = [
  "node",
  "csharp",
  "python",
  "go",
  "rust",
  "java",
  "php",
  "ruby",
  "curl",
  "prompt",
] as const;

export type WebhookVerificationTab = (typeof WEBHOOK_VERIFICATION_TABS)[number];
export type WebhookVerificationLanguageTab = Exclude<WebhookVerificationTab, "prompt">;

export interface WebhookVerificationContext {
  readonly environment?: string | null;
  readonly endpointUrl?: string | null;
  readonly events?: readonly string[];
  readonly subscribeAllEvents?: boolean;
  readonly isEventsRestricted?: boolean;
  readonly isUrlRestricted?: boolean;
}

export function resolveSafeWebhookEndpointHost(ctx?: WebhookVerificationContext): string {
  if (!ctx || ctx.isUrlRestricted) return "https://your-server.example";
  const host = extractSafeWebhookHost(ctx.endpointUrl);
  return host || "https://your-server.example";
}

export function resolveSafeSubscribedEvents(ctx?: WebhookVerificationContext): string[] | null {
  if (!ctx || ctx.isEventsRestricted) return null;
  if (ctx.subscribeAllEvents) return [];
  if (!ctx.events || ctx.events.length === 0) return null;
  return ctx.events
    .map((evt) => evt.trim())
    .filter((evt) => evt.length > 0 && /^[a-z0-9._-]+$/i.test(evt))
    .slice(0, 20);
}

function buildNodeSnippet(targetUrl: string): string {
  return `// .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
// ${WEBHOOK_VERIFICATION_ENV_VAR}=${WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET}
//
// Install: npm install express
import crypto from "node:crypto";
import express from "express";

const app = express();
const MAX_AGE_SECONDS = ${WEBHOOK_REPLAY_WINDOW_SECONDS};

function verifyScripeSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  timestampHeader: string | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !timestampHeader || !/^\\d+$/.test(timestampHeader)) return false;

  const ts = Number(timestampHeader);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(ts) || Math.abs(now - ts) > MAX_AGE_SECONDS) return false;

  // Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
  const digest = crypto
    .createHmac("sha256", secret)
    .update(\`\${timestampHeader}.\`, "utf8")
    .update(rawBody)
    .digest("hex");
  const expected = Buffer.from(\`sha256=\${digest}\`, "utf8");

  // Iterate comma-separated values for 24h zero-downtime dual-signature rotation
  return signatureHeader.split(",").some((part) => {
    const candidate = Buffer.from(part.trim().toLowerCase(), "utf8");
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
  });
}

// Mount express.raw BEFORE express.json() so the request body stays unparsed
app.post(
  "/webhook",
  express.raw({ type: "application/json", limit: "64kb" }),
  (req, res) => {
    const secret = process.env.${WEBHOOK_VERIFICATION_ENV_VAR};
    if (!secret || !Buffer.isBuffer(req.body)) {
      return res.status(500).end();
    }

    const valid = verifyScripeSignature(
      req.body,
      req.header("${WEBHOOK_SIGNATURE_HEADER}"),
      req.header("${WEBHOOK_TIMESTAMP_HEADER}"),
      secret,
    );
    if (!valid) return res.status(401).json({ error: "Invalid webhook signature" });

    // Parse only AFTER verification; deduplicate by event ID for idempotency
    const event = JSON.parse(req.body.toString("utf8")) as { id?: string; type?: string };
    // Queue event for async processing and return 2xx quickly
    void event;
    return res.status(200).json({ received: true });
  },
);
// Configured target: ${targetUrl}`;
}

function buildCSharpSnippet(targetUrl: string): string {
  return `// appsettings / env (NEVER hardcode secrets or paste live secrets into AI chat)
// ${WEBHOOK_VERIFICATION_ENV_VAR}=${WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET}
using System.Globalization;
using System.Security.Cryptography;
using System.Text;

const int MaxAgeSeconds = ${WEBHOOK_REPLAY_WINDOW_SECONDS};
const int MaxPayloadBytes = ${WEBHOOK_MAX_PAYLOAD_BYTES};

app.MapPost("/webhook", async (HttpRequest request) =>
{
    var secret = Environment.GetEnvironmentVariable("${WEBHOOK_VERIFICATION_ENV_VAR}");
    if (string.IsNullOrEmpty(secret)) return Results.StatusCode(500);

    var signatureHeader = request.Headers["${WEBHOOK_SIGNATURE_HEADER}"].ToString();
    var timestampHeader = request.Headers["${WEBHOOK_TIMESTAMP_HEADER}"].ToString();
    if (!long.TryParse(timestampHeader, NumberStyles.None, CultureInfo.InvariantCulture, out var ts))
        return Results.Unauthorized();

    var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
    if (Math.Abs(now - ts) > MaxAgeSeconds) return Results.Unauthorized();

    // Read raw unparsed bytes incrementally (enforce 64 KB cap before buffering full body)
    request.EnableBuffering();
    using var buffer = new MemoryStream(MaxPayloadBytes);
    var chunk = new byte[8192];
    int bytesRead;
    while ((bytesRead = await request.Body.ReadAsync(chunk)) > 0)
    {
        if (buffer.Length + bytesRead > MaxPayloadBytes) return Results.StatusCode(413);
        buffer.Write(chunk, 0, bytesRead);
    }

    var prefix = Encoding.UTF8.GetBytes($"{timestampHeader}.");
    var rawBody = buffer.ToArray();
    var signedPayload = new byte[prefix.Length + rawBody.Length];
    Buffer.BlockCopy(prefix, 0, signedPayload, 0, prefix.Length);
    Buffer.BlockCopy(rawBody, 0, signedPayload, prefix.Length, rawBody.Length);

    var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), signedPayload);
    var expected = Encoding.UTF8.GetBytes($"sha256={Convert.ToHexStringLower(hash)}");

    // Constant-time match across comma-separated dual signatures (24h grace window)
    var valid = signatureHeader.Split(',').Any(part =>
    {
        var candidate = Encoding.UTF8.GetBytes(part.Trim().ToLowerInvariant());
        return candidate.Length == expected.Length &&
               CryptographicOperations.FixedTimeEquals(candidate, expected);
    });
    if (!valid) return Results.Unauthorized();

    // Deduplicate by event ID, enqueue async work, and respond 2xx immediately
    return Results.Ok(new { received = true });
});
// Configured target: ${targetUrl}`;
}

export function buildWebhookVerificationSnippet(
  tab: WebhookVerificationLanguageTab,
  ctx?: WebhookVerificationContext,
): string {
  const targetUrl = resolveSafeWebhookEndpointHost(ctx);
  switch (tab) {
    case "node":
      return buildNodeSnippet(targetUrl);
    case "csharp":
      return buildCSharpSnippet(targetUrl);
    case "python":
      return buildPythonSnippet(targetUrl);
    case "go":
      return buildGoSnippet(targetUrl);
    case "rust":
      return buildRustSnippet(targetUrl);
    case "java":
      return buildJavaSnippet(targetUrl);
    case "php":
      return buildPhpSnippet(targetUrl);
    case "ruby":
      return buildRubySnippet(targetUrl);
    case "curl":
      return buildCurlSnippet(targetUrl);
  }
}
