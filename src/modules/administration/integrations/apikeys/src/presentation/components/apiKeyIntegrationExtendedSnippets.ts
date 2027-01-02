/**
 * Extended OWASP-hardened server-side snippet builders (PowerShell, Go, Rust, Java, PHP, Ruby).
 *
 * Security invariants:
 * - Zero hardcoded secrets; reads `SCRIPE_API_KEY` / `SCRIPE_API_URL` from env only.
 * - Rejects non-HTTPS URLs and CR/LF-containing API keys before sending.
 * - Disables automatic redirects so `X-API-Key` is never forwarded cross-origin.
 * - Enforces a 15s timeout and bounded 429/503 retries honoring ASCII `Retry-After` (<= 30s).
 */

export type ApiKeyExtendedLanguageTab = "powershell" | "go" | "rust" | "java" | "php" | "ruby";

export const BASE_LANGUAGE_GUIDANCE = {
  curl: "Implement a Bash helper script (bash / curl 8.3+) that reads SCRIPE_API_KEY from the environment via process substitution (never argv), rejects CR/LF keys, enforces --proto '=https', sets --max-time 15, retries 429/503 with bounded backoff, and never prints secrets or raw auth headers.",
  node: "Implement a typed server-side Node.js 22+ / TypeScript client using native fetch, AbortSignal.timeout(15_000), redirect: 'manual', bounded exponential backoff honoring Retry-After on 429/503, and unit tests using your repo's test runner.",
  python:
    "Implement a typed server-side Python 3.11+ client (using the project's existing HTTP library such as httpx/requests, or stdlib urllib if none exists), 15s timeout, redirect disabled, bounded Retry-After/503 backoff, and pytest unit tests.",
  dotnet:
    "Implement a typed C# / .NET 10 client registered via IHttpClientFactory (AllowAutoRedirect = false, UseCookies = false, Timeout = 15s), reading SCRIPE_API_KEY from configuration/env, bounded 429/503 backoff, and xUnit unit tests.",
} as const;

export const EXTENDED_LANGUAGE_GUIDANCE: Record<ApiKeyExtendedLanguageTab, string> = {
  powershell:
    "Implement a PowerShell 7+ module/script using HttpClient (AllowAutoRedirect = false, UseCookies = false, Timeout = 15s), reading $env:SCRIPE_API_KEY securely without echoing secrets, bounded 429/503 backoff, and Pester unit tests.",
  go: "Implement a typed Go 1.22+ client using net/http with CheckRedirect returning http.ErrUseLastResponse, Timeout: 15s, strict https:// and CR/LF checks, bounded 429/503 Retry-After backoff, and standard testing unit tests.",
  rust: "Implement a typed Rust client using reqwest with redirect::Policy::none(), 15s timeout, strict https:// and CR/LF checks, bounded 429/503 Retry-After backoff (ASCII digits <= 30s), zero secret Display/Debug logging, and cargo tests.",
  java: "Implement a Java 21+ client using java.net.http.HttpClient with Redirect.NEVER, 15s connect/request timeouts, strict https:// and CR/LF checks, bounded 429/503 Retry-After backoff, and JUnit 5 tests.",
  php: "Implement a PHP 8.2+ client using ext-curl with CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, 15s timeout, strict https:// and CR/LF checks, bounded 429/503 Retry-After backoff, and PHPUnit tests.",
  ruby: "Implement a Ruby 3.2+ client using stdlib Net::HTTP (use_ssl + VERIFY_PEER, never auto-following redirects), 15s open/read timeouts, strict https:// and CR/LF checks, bounded 429/503 Retry-After backoff, and RSpec/Minitest tests.",
};

/** Builds a hardened server-side client snippet for Go, Rust, Java, PHP, or Ruby. */
export function buildExtendedApiKeySnippet(
  tab: ApiKeyExtendedLanguageTab,
  slashHeader: string,
  hashHeader: string,
): string {
  switch (tab) {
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

    case "go":
      return `${slashHeader}
// Go 1.22+ stdlib client — server-side only; never log SCRIPE_API_KEY.
package scripe

import (
	"context"
	"errors"
	"io"
	"math"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

func CallAPI(ctx context.Context) (int, error) {
	rawURL := strings.TrimSpace(os.Getenv("SCRIPE_API_URL"))
	apiKey := strings.TrimSpace(os.Getenv("SCRIPE_API_KEY"))
	parsed, err := url.Parse(rawURL)
	if err != nil || parsed.Scheme != "https" || parsed.Host == "" || apiKey == "" || strings.ContainsAny(apiKey, "\\r\\n") {
		return 0, errors.New("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required")
	}
	client := &http.Client{
		Timeout: 15 * time.Second,
		CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
	for attempt := 0; attempt < 3; attempt++ {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, parsed.String(), nil)
		if err != nil {
			return 0, err
		}
		req.Header.Set("X-API-Key", apiKey)
		req.Header.Set("Accept", "application/json")
		resp, err := client.Do(req)
		if err != nil {
			return 0, err
		}
		_, _ = io.Copy(io.Discard, resp.Body)
		_ = resp.Body.Close()
		if (resp.StatusCode != 429 && resp.StatusCode != 503) || attempt == 2 {
			return resp.StatusCode, nil
		}
		delay := time.Duration(math.Min(500*math.Pow(2, float64(attempt)), 8000)) * time.Millisecond
		if s, err := strconv.Atoi(strings.TrimSpace(resp.Header.Get("Retry-After"))); err == nil && s > 0 {
			if s > 30 {
				s = 30
			}
			delay = time.Duration(s) * time.Second
		}
		select {
		case <-time.After(delay):
		case <-ctx.Done():
			return 0, ctx.Err()
		}
	}
	return 0, nil
}`;

    case "rust":
      return `${slashHeader}
// Rust (reqwest blocking + url) — server-side only; never print SCRIPE_API_KEY.
use std::{env, thread, time::Duration};
use reqwest::{blocking::Client, header::RETRY_AFTER, redirect::Policy, StatusCode};

pub fn call_scripe_api() -> Result<u16, Box<dyn std::error::Error>> {
    let raw_url = env::var("SCRIPE_API_URL")?.trim().to_string();
    let api_key = env::var("SCRIPE_API_KEY")?.trim().to_string();
    let parsed = reqwest::Url::parse(&raw_url)?;
    if parsed.scheme() != "https" || parsed.host_str().is_none() || api_key.is_empty() || api_key.contains(['\\r', '\\n']) {
        return Err("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required".into());
    }
    let client = Client::builder()
        .redirect(Policy::none())
        .timeout(Duration::from_secs(15))
        .build()?;
    for attempt in 0..3u32 {
        let resp = client
            .get(parsed.clone())
            .header("X-API-Key", &api_key)
            .header("Accept", "application/json")
            .send()?;
        let status = resp.status();
        if (status != StatusCode::TOO_MANY_REQUESTS && status != StatusCode::SERVICE_UNAVAILABLE) || attempt == 2 {
            return Ok(status.as_u16());
        }
        let retry_secs = resp.headers()
            .get(RETRY_AFTER)
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit()))
            .and_then(|s| s.parse::<u64>().ok())
            .filter(|&s| s > 0)
            .map(|s| s.min(30));
        let wait = retry_secs.map(Duration::from_secs)
            .unwrap_or_else(|| Duration::from_millis((500u64 << attempt).min(8_000)));
        thread::sleep(wait);
    }
    Ok(0)
}`;

    case "java":
      return `${slashHeader}
// Java 21+ stdlib HttpClient — server-side only; never log SCRIPE_API_KEY.
import java.net.URI;
import java.net.http.*;
import java.time.Duration;

public final class ScripeApiClient {
    public static int callApi() throws Exception {
        String rawUrl = System.getenv().getOrDefault("SCRIPE_API_URL", "").trim();
        String apiKey = System.getenv().getOrDefault("SCRIPE_API_KEY", "").trim();
        URI uri = URI.create(rawUrl);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                || apiKey.isEmpty() || apiKey.indexOf('\\r') >= 0 || apiKey.indexOf('\\n') >= 0) {
            throw new IllegalArgumentException("HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.");
        }
        HttpClient client = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)
                .connectTimeout(Duration.ofSeconds(15))
                .build();
        HttpRequest req = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(15))
                .header("X-API-Key", apiKey)
                .header("Accept", "application/json")
                .GET()
                .build();
        for (int attempt = 0; attempt < 3; attempt++) {
            HttpResponse<Void> res = client.send(req, HttpResponse.BodyHandlers.discarding());
            int code = res.statusCode();
            if ((code != 429 && code != 503) || attempt == 2) return code;
            String ra = res.headers().firstValue("Retry-After").orElse("").trim();
            long delayMs = ra.matches("[0-9]{1,9}") && Long.parseLong(ra) > 0
                    ? Math.min(Long.parseLong(ra) * 1_000L, 30_000L)
                    : Math.min(500L * (1L << attempt), 8_000L);
            Thread.sleep(delayMs);
        }
        return 0;
    }
}`;

    case "php":
      return `<?php
${slashHeader}
// PHP 8.2+ ext-curl — server-side only; never echo SCRIPE_API_KEY.
declare(strict_types=1);

function callScripeApi(): int {
    $url = trim((string) getenv('SCRIPE_API_URL'));
    $apiKey = trim((string) getenv('SCRIPE_API_KEY'));
    $parts = parse_url($url);
    if (($parts['scheme'] ?? '') !== 'https' || empty($parts['host']) || $apiKey === '' || preg_match('/[\\r\\n]/', $apiKey)) {
        throw new InvalidArgumentException('HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required.');
    }
    for ($attempt = 0; $attempt < 3; $attempt++) {
        $retryAfter = null;
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_NOBODY => false,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_HTTPHEADER => ['X-API-Key: ' . $apiKey, 'Accept: application/json'],
            CURLOPT_HEADERFUNCTION => static function ($_, string $line) use (&$retryAfter): int {
                if (stripos($line, 'Retry-After:') === 0) {
                    $retryAfter = trim(substr($line, 12));
                }
                return strlen($line);
            },
        ]);
        $ok = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if ($ok === false) return 0;
        if (($status !== 429 && $status !== 503) || $attempt === 2) return $status;
        $delayMs = ($retryAfter !== null && ctype_digit($retryAfter) && (int) $retryAfter > 0)
            ? min((int) $retryAfter * 1000, 30000)
            : min(500 * (2 ** $attempt), 8000);
        usleep($delayMs * 1000);
    }
    return 0;
}`;

    case "ruby":
      return `${hashHeader}
# Ruby 3.2+ stdlib Net::HTTP — does not auto-follow redirects; never log SCRIPE_API_KEY.
require "net/http"
require "openssl"
require "uri"

def call_scripe_api
  raw_url = ENV.fetch("SCRIPE_API_URL", "").strip
  api_key = ENV.fetch("SCRIPE_API_KEY", "").strip
  uri = URI.parse(raw_url)
  if uri.scheme != "https" || uri.host.to_s.empty? || api_key.empty? || api_key.match?(/[\\r\\n]/)
    raise ArgumentError, "HTTPS SCRIPE_API_URL and valid SCRIPE_API_KEY are required"
  end

  3.times do |attempt|
    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = true
    http.verify_mode = OpenSSL::SSL::VERIFY_PEER
    http.open_timeout = 15
    http.read_timeout = 15
    req = Net::HTTP::Get.new(uri.request_uri, { "X-API-Key" => api_key, "Accept" => "application/json" })
    res = http.request(req)
    code = res.code.to_i
    return code if (code != 429 && code != 503) || attempt == 2

    ra = res["Retry-After"].to_s.strip
    delay = ra.match?(/\\A[0-9]+\\z/) && ra.to_i.positive? ? [ra.to_i, 30].min : [0.5 * (2**attempt), 8.0].min
    sleep(delay)
  end
  0
end`;
  }
}
