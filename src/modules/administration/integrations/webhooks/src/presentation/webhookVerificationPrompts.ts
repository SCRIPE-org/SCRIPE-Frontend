/**
 * Pure TypeScript English AI coding-agent prompt builders for SCRIPE CONNECT webhooks.
 *
 * Every prompt is strictly English, secret-free (uses env var placeholder only),
 * FLS-safe (omits restricted event names or URLs), and encodes all 5 OWASP + dual-sig rules.
 */
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../domain/entities/WebhookMetadata";
import {
  WEBHOOK_REPLAY_WINDOW_SECONDS,
  WEBHOOK_VERIFICATION_ENV_VAR,
  WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET,
  resolveSafeSubscribedEvents,
  resolveSafeWebhookEndpointHost,
  type WebhookVerificationContext,
  type WebhookVerificationTab,
} from "./webhookVerificationSnippets";

const RUNTIME_GUIDANCE: Record<
  Exclude<WebhookVerificationTab, "prompt">,
  { readonly stack: string; readonly rawBodyNote: string; readonly compareFn: string }
> = {
  node: {
    stack: "Node.js / TypeScript",
    rawBodyNote:
      "Mount express.raw({ type: 'application/json', limit: '64kb' }) (or await req.text() in Next.js App Router) BEFORE any JSON body parser.",
    compareFn: "crypto.timingSafeEqual on equal-length UTF-8 Buffers",
  },
  csharp: {
    stack: "C# / ASP.NET Core",
    rawBodyNote:
      "Call Request.EnableBuffering() and read the raw unparsed MemoryStream bytes (capped at 64 KB) before any JSON model binding.",
    compareFn: "CryptographicOperations.FixedTimeEquals on equal-length UTF-8 spans",
  },
  python: {
    stack: "Python (FastAPI / Django)",
    rawBodyNote:
      "Read await request.body() in FastAPI (or request.body in Django) as raw bytes before calling json.loads.",
    compareFn: "hmac.compare_digest",
  },
  go: {
    stack: "Go (net/http / Gin)",
    rawBodyNote:
      "Wrap r.Body with http.MaxBytesReader(w, r.Body, 64<<10) and read raw bytes with io.ReadAll before decoding JSON.",
    compareFn: "hmac.Equal",
  },
  rust: {
    stack: "Rust (Axum / Actix)",
    rawBodyNote:
      "Extract raw axum::body::Bytes (never axum::Json) and reject payloads exceeding 65536 bytes with HTTP 413 before parsing.",
    compareFn: "subtle::ConstantTimeEq on equal-length UTF-8 byte slices",
  },
  java: {
    stack: "Java (Spring Boot)",
    rawBodyNote:
      "Bind @RequestBody byte[] rawBody directly (never a DTO or Map) and reject payloads exceeding 65536 bytes with HTTP 413 before parsing.",
    compareFn: "MessageDigest.isEqual on UTF-8 bytes",
  },
  php: {
    stack: "PHP (plain PHP / Laravel)",
    rawBodyNote:
      "Read raw unparsed bytes via file_get_contents('php://input', false, null, 0, 65537) (or $request->getContent() in Laravel) and reject payloads > 65536 bytes before json_decode.",
    compareFn: "hash_equals",
  },
  ruby: {
    stack: "Ruby (Sinatra / Rails)",
    rawBodyNote:
      "Rewind and read request.body.read(65537) as raw unparsed bytes before calling JSON.parse, rejecting payloads > 65536 bytes with HTTP 413.",
    compareFn: "OpenSSL.fixed_length_secure_compare guarded by bytesize equality",
  },
  curl: {
    stack: "Shell / cURL test script + receiving endpoint",
    rawBodyNote:
      "Send --data-raw with the exact signed bytes and verify the receiving handler reads raw unparsed bytes (never re-serialized JSON).",
    compareFn:
      "constant-time equality in the receiving server (e.g. timingSafeEqual / FixedTimeEquals / hmac.compare_digest / hmac.Equal)",
  },
};

function formatContextSection(ctx?: WebhookVerificationContext): string {
  const lines: string[] = [];
  if (ctx?.environment) {
    lines.push(`- Environment: ${ctx.environment}`);
  }
  const host = resolveSafeWebhookEndpointHost(ctx);
  if (!ctx?.isUrlRestricted && host !== "https://your-server.example") {
    lines.push(`- Target endpoint origin: ${host}`);
  }
  const events = resolveSafeSubscribedEvents(ctx);
  if (events !== null) {
    if (events.length === 0) {
      lines.push("- Subscribed events: All authorized tenant events");
    } else {
      lines.push(`- Subscribed event types: ${events.join(", ")}`);
    }
  }
  return lines.length > 0 ? `\nNon-secret integration context:\n${lines.join("\n")}\n` : "";
}

const SHARED_SECURITY_RULES = [
  `1. Raw body integrity: verify against the exact raw unparsed request bytes/body (never re-serialized JSON). Enforce the 64 KB payload limit.`,
  `2. Real SCRIPE headers ONLY: read \`${WEBHOOK_SIGNATURE_HEADER}\` and \`${WEBHOOK_TIMESTAMP_HEADER}\` (do not invent alternative header names).`,
  `3. Replay protection: parse \`${WEBHOOK_TIMESTAMP_HEADER}\` as a strict integer Unix timestamp (seconds) and reject requests with clock drift > ${WEBHOOK_REPLAY_WINDOW_SECONDS} seconds (5 minutes).`,
  `4. HMAC formula & secret hygiene: compute \`sha256=HMAC-SHA256(${WEBHOOK_VERIFICATION_ENV_VAR}, "{timestamp}.{rawBody}")\` in lowercase hex reading \`${WEBHOOK_VERIFICATION_ENV_VAR}\` from server environment variables. Document \`${WEBHOOK_VERIFICATION_ENV_VAR}=${WEBHOOK_VERIFICATION_PLACEHOLDER_SECRET}\` in \`.env.example\`. NEVER ask me to paste my live webhook signing secret into chat, NEVER hardcode secrets, and NEVER expose secrets in frontend bundles.`,
  `5. Constant-time dual-signature rotation: split \`${WEBHOOK_SIGNATURE_HEADER}\` on \`,\`, trim and lowercase each entry, and match in constant time so both current and previous signatures succeed during the 24-hour rotation grace window (\`sha256=<current>,sha256=<previous>\`).`,
  `6. Fast 2xx & idempotency: respond HTTP 200 quickly after verifying signature, enqueue business work asynchronously, and deduplicate deliveries by event/delivery ID for idempotent handling.`,
].join("\n");

const REQUIRED_TESTS = [
  "- Valid current signature returns HTTP 200.",
  "- Tampered raw body (even whitespace change) returns HTTP 401.",
  `- Expired or future \`${WEBHOOK_TIMESTAMP_HEADER}\` (> ${WEBHOOK_REPLAY_WINDOW_SECONDS}s drift) returns HTTP 401.`,
  "- Comma-separated dual-signature header where only the previous (2nd) signature matches returns HTTP 200.",
  "- Missing secret env var fails closed (HTTP 500, never accepts unsigned requests).",
].join("\n");

/**
 * Generates an English, zero-secret AI coding-agent prompt tailored to the active tab.
 */
export function buildWebhookVerificationAiPrompt(
  tab: WebhookVerificationTab,
  ctx?: WebhookVerificationContext,
): string {
  const contextSection = formatContextSection(ctx);

  if (tab === "prompt") {
    return `You are helping me implement production-grade SCRIPE CONNECT webhook signature verification in this repository.

First, inspect the repository manifests (\`package.json\`, \`*.csproj\`, \`pyproject.toml\`, \`go.mod\`, \`Cargo.toml\`, \`pom.xml\`, \`build.gradle\`, \`composer.json\`, \`Gemfile\`) to detect the language, web framework (Express, Next.js App Router, FastAPI, Django, ASP.NET Core, Axum, Spring Boot, Laravel, Rails, Sinatra, Gin, etc.), existing webhook route, queue/background worker pattern, and test runner. If the framework or idempotency store is ambiguous, discuss architecture trade-offs briefly before writing code.

Watch out for raw-body middleware pitfalls: global JSON parsers (\`express.json()\`, Next.js \`req.json()\`, ASP.NET Core model binding, DRF parsed \`request.data\`) mutate or re-serialize whitespace and break HMAC verification. Capture the exact raw bytes first.
${contextSection}
Mandatory security contract:
${SHARED_SECURITY_RULES}

Use the language's constant-time comparison primitive (\`crypto.timingSafeEqual\`, \`CryptographicOperations.FixedTimeEquals\`, \`hmac.compare_digest\`, \`hmac.Equal\`, \`subtle::ConstantTimeEq\`, \`MessageDigest.isEqual\`, \`hash_equals\`, \`OpenSSL.fixed_length_secure_compare\`).

Add automated unit tests covering:
${REQUIRED_TESTS}`;
  }

  const runtime = RUNTIME_GUIDANCE[tab];
  return `Implement production-grade SCRIPE CONNECT webhook signature verification in ${runtime.stack}.

First, inspect my repository to match existing route structure, configuration/env loading, logging, async queue pattern, and test runner.
${contextSection}
Raw-body middleware requirement:
- ${runtime.rawBodyNote}

Constant-time comparison:
- Use ${runtime.compareFn}.

Mandatory security contract:
${SHARED_SECURITY_RULES}

Add automated unit tests covering:
${REQUIRED_TESTS}`;
}
