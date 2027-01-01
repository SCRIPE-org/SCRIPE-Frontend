/**
 * Pure zero-secret snippet and AI-prompt builders for SCRIPE API Keys.
 * Uses only `SCRIPE_API_KEY` env reads + `REPLACE_WITH_YOUR_SCRIPE_API_KEY`, rejects
 * non-HTTPS/credentialed URLs, and omits FLS-restricted scopes and environment.
 */
import { isApiKeyEnvironment, type ApiKeyEnvironment } from "../../domain/entities/ApiKeyMetadata";
export const API_KEY_INTEGRATION_TABS = [
  "curl",
  "node",
  "python",
  "dotnet",
  "powershell",
  "other",
] as const;
export type ApiKeyIntegrationTab = (typeof API_KEY_INTEGRATION_TABS)[number];
export type ApiKeyLanguageTab = Exclude<ApiKeyIntegrationTab, "other">;
export interface ApiKeyIntegrationContext {
  readonly baseUrl?: string | null;
  readonly environment?: ApiKeyEnvironment;
  readonly scopes?: readonly string[];
  readonly isScopesRestricted?: boolean;
  readonly isEnvironmentRestricted?: boolean;
}
export const API_KEY_ENV_PLACEHOLDER = "REPLACE_WITH_YOUR_SCRIPE_API_KEY";
export const API_KEY_FALLBACK_BASE_URL = "https://api.your-scripe-host.example/api";

/** Resolves a safe HTTPS API base URL stripped of userinfo, query, and hash. */
export function resolveSafeApiBaseUrl(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return API_KEY_FALLBACK_BASE_URL;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return API_KEY_FALLBACK_BASE_URL;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath || "/api"}`;
  } catch {
    return API_KEY_FALLBACK_BASE_URL;
  }
}

/** Resolves an allowlisted environment, returning null when restricted or invalid. */
export function resolveSafeApiKeyEnvironment(
  environment?: ApiKeyEnvironment,
  isEnvironmentRestricted?: boolean,
): ApiKeyEnvironment | null {
  if (isEnvironmentRestricted) return null;
  if (environment == null) return "Production";
  return isApiKeyEnvironment(environment) ? environment : null;
}

function safeScopes(ctx: ApiKeyIntegrationContext): readonly string[] {
  if (ctx.isScopesRestricted || !ctx.scopes?.length) return [];
  return [...new Set(ctx.scopes.map((s) => s.trim()).filter((s) => /^[a-z0-9._:-]+$/i.test(s)))];
}

function contextHeaderLines(ctx: ApiKeyIntegrationContext, prefix: string): string[] {
  const baseUrl = resolveSafeApiBaseUrl(ctx.baseUrl);
  const env = resolveSafeApiKeyEnvironment(ctx.environment, ctx.isEnvironmentRestricted);
  const scopes = safeScopes(ctx);
  const lines = [
    `${prefix} .env.example: SCRIPE_API_URL=${baseUrl}/v1/YOUR_RESOURCE`,
    `${prefix} .env.example: SCRIPE_API_KEY=${API_KEY_ENV_PLACEHOLDER}`,
    env ? `${prefix} Environment: ${env} | Header: X-API-Key` : `${prefix} Header: X-API-Key`,
  ];
  if (scopes.length > 0) {
    lines.push(`${prefix} Granted scopes: ${scopes.join(", ")}`);
  }
  return lines;
}

/**
 * Builds a production-hardened server-side snippet for the selected language tab.
 * Never embeds any real API key; reads `SCRIPE_API_KEY` and `SCRIPE_API_URL` from env.
 */
export function buildApiKeySnippet(
  tab: ApiKeyLanguageTab,
  ctx: ApiKeyIntegrationContext = {},
): string {
  const hashHeader = contextHeaderLines(ctx, "#").join("\n");
  const slashHeader = contextHeaderLines(ctx, "//").join("\n");

  switch (tab) {
    case "curl":
      return `#!/usr/bin/env bash
${hashHeader}
# Bash / curl 8.3+ — run on a trusted server only. Never log the key or pass it in URLs.
set -euo pipefail
: "\${SCRIPE_API_URL:?Set SCRIPE_API_URL to your HTTPS endpoint}"
: "\${SCRIPE_API_KEY:?Set SCRIPE_API_KEY from your secret manager}"
case "$SCRIPE_API_URL" in https://*) ;; *) echo "000"; exit 1 ;; esac
case "$SCRIPE_API_KEY" in *$'\\r'*|*$'\\n'*) echo "000"; exit 1 ;; esac

curl --silent --show-error --fail-with-body \\
  --proto '=https' --max-time 15 \\
  --retry 3 --retry-delay 1 \\
  --header @<(printf 'X-API-Key: %s\\n' "$SCRIPE_API_KEY") \\
  --write-out '\\nHTTP %{http_code}\\n' \\
  "$SCRIPE_API_URL"`;

    case "node":
      return `${slashHeader}
// Node.js 22+ / TypeScript — server-side only (never import in browser bundles).
export async function callScripeApi(urlString = process.env.SCRIPE_API_URL ?? ""): Promise<number> {
  const apiKey = process.env.SCRIPE_API_KEY?.trim() ?? "";
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    throw new Error("SCRIPE_API_URL is missing or invalid.");
  }
  if (url.protocol !== "https:" || !apiKey || /[\\r\\n]/.test(apiKey)) {
    throw new Error("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.");
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      method: "GET",
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status !== 429 && res.status !== 503) {
      await res.body?.cancel().catch(() => {});
      return res.status;
    }
    const retryAfterSec = Number(res.headers.get("retry-after"));
    const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
      ? Math.min(retryAfterSec * 1_000, 30_000)
      : Math.min(500 * 2 ** attempt, 8_000);
    await res.body?.cancel().catch(() => {});
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, delayMs));
    else return res.status;
  }
  return 0;
}`;

    case "python":
      return `${hashHeader}
# Python 3.11+ server-side client (stdlib only; zero secret logging).
import os, time, urllib.error, urllib.request
from urllib.parse import urlparse

class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

_OPENER = urllib.request.build_opener(_NoRedirect)

def call_scripe_api(url: str | None = None) -> int:
    target = (url or os.environ.get("SCRIPE_API_URL", "")).strip()
    api_key = os.environ.get("SCRIPE_API_KEY", "").strip()
    parsed = urlparse(target)
    if parsed.scheme != "https" or not parsed.netloc or not api_key or "\\r" in api_key or "\\n" in api_key:
        raise ValueError("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.")

    req = urllib.request.Request(target, headers={"X-API-Key": api_key, "Accept": "application/json"}, method="GET")
    for attempt in range(3):
        try:
            with _OPENER.open(req, timeout=15) as resp:
                return int(resp.status)
        except urllib.error.HTTPError as err:
            if err.code not in (429, 503) or attempt == 2:
                return int(err.code)
            retry_after = err.headers.get("Retry-After") if err.headers else None
            cleaned = retry_after.strip() if retry_after else ""
            delay = min(float(cleaned), 30.0) if cleaned.isascii() and cleaned.isdigit() else min(0.5 * (2 ** attempt), 8.0)
            time.sleep(delay)
    return 0`;

    case "dotnet":
      return `${slashHeader}
// C# / .NET 10 server-side client — inject SCRIPE_API_KEY via Secret Manager / env.
using System.Net;
using System.Net.Http;

public static async Task<HttpStatusCode> CallScripeApiAsync(CancellationToken ct = default)
{
    var rawUrl = Environment.GetEnvironmentVariable("SCRIPE_API_URL") ?? "";
    var apiKey = Environment.GetEnvironmentVariable("SCRIPE_API_KEY")?.Trim() ?? "";
    if (!Uri.TryCreate(rawUrl, UriKind.Absolute, out var uri) ||
        uri.Scheme != Uri.UriSchemeHttps ||
        string.IsNullOrEmpty(apiKey) || apiKey.Contains('\\r') || apiKey.Contains('\\n'))
    {
        throw new InvalidOperationException("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.");
    }

    using var http = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
    {
        Timeout = TimeSpan.FromSeconds(15),
    };
    for (var attempt = 0; attempt < 3; attempt++)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, uri);
        req.Headers.Add("X-API-Key", apiKey);
        req.Headers.Accept.ParseAdd("application/json");
        using var res = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
        if ((int)res.StatusCode is not (429 or 503) || attempt == 2) return res.StatusCode;
        var retryAfter = res.Headers.RetryAfter?.Delta is { } delta && delta > TimeSpan.Zero
            ? delta
            : TimeSpan.FromMilliseconds(Math.Min(500 * Math.Pow(2, attempt), 8_000));
        await Task.Delay(retryAfter <= TimeSpan.FromSeconds(30) ? retryAfter : TimeSpan.FromSeconds(30), ct);
    }
    return 0;
}`;

    case "powershell":
      return `${hashHeader}
# PowerShell 7+ server-side automation — never echo $env:SCRIPE_API_KEY.
$ErrorActionPreference = 'Stop'
[uri]$uri = $null
$key = $env:SCRIPE_API_KEY
if (-not [uri]::TryCreate($env:SCRIPE_API_URL, [UriKind]::Absolute, [ref]$uri) -or $uri.Scheme -ne 'https' -or [string]::IsNullOrWhiteSpace($key) -or $key -match '[\\r\\n]') {
  throw 'HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.'
}
$handler = [System.Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$http = [System.Net.Http.HttpClient]::new($handler)
$http.Timeout = [TimeSpan]::FromSeconds(15)
$http.DefaultRequestHeaders.Add('X-API-Key', $key)
try {
  for ($attempt = 0; $attempt -lt 3; $attempt++) {
    $res = $http.GetAsync($uri, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    try {
      $code = [int]$res.StatusCode
      if ($code -notin 429, 503 -or $attempt -eq 2) { return $code }
      $wait = if ($res.Headers.RetryAfter -and $res.Headers.RetryAfter.Delta -and $res.Headers.RetryAfter.Delta.TotalSeconds -gt 0) { [Math]::Min($res.Headers.RetryAfter.Delta.TotalSeconds, 30) } else { [Math]::Min(0.5 * [Math]::Pow(2, $attempt), 8) }
      Start-Sleep -Milliseconds ([int]($wait * 1000))
    } finally { $res.Dispose() }
  }
} finally { $http.Dispose() }`;
  }
}

const LANGUAGE_GUIDANCE: Record<ApiKeyLanguageTab, string> = {
  curl: "Implement a Bash helper script (bash / curl 8.3+) that reads SCRIPE_API_KEY from the environment via process substitution (never argv), rejects CR/LF keys, enforces --proto '=https', sets --max-time 15, retries 429/503 with bounded backoff, and never prints secrets or raw auth headers.",
  node: "Implement a typed server-side Node.js 22+ / TypeScript client using native fetch, AbortSignal.timeout(15_000), redirect: 'manual', bounded exponential backoff honoring Retry-After on 429/503, and unit tests using your repo's test runner.",
  python:
    "Implement a typed server-side Python 3.11+ client (using the project's existing HTTP library such as httpx/requests, or stdlib urllib if none exists), 15s timeout, redirect disabled, bounded Retry-After/503 backoff, and pytest unit tests.",
  dotnet:
    "Implement a typed C# / .NET 10 client registered via IHttpClientFactory (AllowAutoRedirect = false, UseCookies = false, Timeout = 15s), reading SCRIPE_API_KEY from configuration/env, bounded 429/503 backoff, and xUnit unit tests.",
  powershell:
    "Implement a PowerShell 7+ module/script using HttpClient (AllowAutoRedirect = false, UseCookies = false, Timeout = 15s), reading $env:SCRIPE_API_KEY securely without echoing secrets, bounded 429/503 backoff, and Pester unit tests.",
};

/**
 * Builds an always-English OWASP-hardened AI coding agent prompt for any integration tab.
 * Never embeds any live secret or restricted scope metadata.
 */
export function buildApiKeyAiPrompt(
  tab: ApiKeyIntegrationTab,
  ctx: ApiKeyIntegrationContext = {},
): string {
  const baseUrl = resolveSafeApiBaseUrl(ctx.baseUrl);
  const env = resolveSafeApiKeyEnvironment(ctx.environment, ctx.isEnvironmentRestricted);
  const scopes = safeScopes(ctx);
  const scopeLine =
    scopes.length > 0
      ? `- Granted scopes on this key: ${scopes.join(", ")}`
      : "- Granted scopes: omit or confirm required scopes with the tenant admin (never request broad wildcards)";
  const contextLines = [
    `- API Base URL: ${baseUrl} (confirm the exact versioned HTTPS endpoint path in SCRIPE docs; set SCRIPE_API_URL in server env)`,
    ...(env ? [`- Environment: ${env}`] : []),
    "- Auth Header: X-API-Key: <value from SCRIPE_API_KEY env var>",
    scopeLine,
  ].join("\n");

  const targetSection =
    tab === "other"
      ? `Task:
1. Inspect this repository first (package.json, *.csproj, pyproject.toml, go.mod, composer.json, Gemfile, pom.xml, build.gradle, Cargo.toml) to detect the language, framework, HTTP client, config system, and test runner.
2. If the integration boundary, target endpoint path, or secret-storage mechanism is ambiguous, summarize the trade-offs and confirm with me before writing code.
3. Implement a clean, minimal server-side SCRIPE API client using this repository's existing conventions and write unit tests.`
      : `Task:
${LANGUAGE_GUIDANCE[tab]}`;

  return `Integrate this server-side repository with the SCRIPE API using an API key.

SECURITY REQUIREMENT: NEVER ask me to paste my live API key into chat; never hardcode secrets or expose keys in browser bundles (e.g., VITE_*, NEXT_PUBLIC_*, REACT_APP_*); never log SCRIPE_API_KEY or the X-API-Key header; wire env var SCRIPE_API_KEY with .env.example placeholder ${API_KEY_ENV_PLACEHOLDER}.

Context (non-secret metadata):
${contextLines}

${targetSection}

Required Safeguards & Tests:
- Validate HTTPS-only URL and reject empty or CR/LF-containing API keys before sending.
- Disable automatic redirects so X-API-Key is never forwarded to another origin.
- Apply a 15s request timeout and bounded exponential backoff on 429 (honoring Retry-After up to 30s) and transient 503 responses.
- Map 401/403/429/503/network errors to sanitized diagnostics without printing raw keys or sensitive payloads.
- Add .env.example entries for SCRIPE_API_URL and SCRIPE_API_KEY=${API_KEY_ENV_PLACEHOLDER}.
- Add unit tests covering 200 success, 401/403 refusal, 429 Retry-After backoff, 503 transient failure, non-HTTPS URL rejection, and newline key rejection.`;
}
