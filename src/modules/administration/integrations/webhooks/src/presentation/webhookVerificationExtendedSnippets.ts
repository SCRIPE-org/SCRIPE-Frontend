/**
 * Rust, Java, PHP, and Ruby signature-verification snippet builders paired with
 * `webhookVerificationSnippets.ts` (split to keep every module well under 300 lines).
 *
 * Strictly enforces raw unparsed body bytes (<= 64 KB), `X-Webhook-Signature` /
 * `X-Webhook-Timestamp`, `<= 300s` replay window, strict ASCII integer timestamps,
 * env-var-only secrets, and constant-time dual-signature matching.
 */
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../domain/entities/WebhookMetadata";

const REPLAY_WINDOW_SECONDS = 300;
const MAX_PAYLOAD_BYTES = 65536;
const ENV_VAR = "SCRIPE_WEBHOOK_SECRET";
const PLACEHOLDER_SECRET = "REPLACE_WITH_YOUR_SCRIPE_WEBHOOK_SECRET";

export function buildRustSnippet(targetUrl: string): string {
  return `// .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
// ${ENV_VAR}=${PLACEHOLDER_SECRET}
//
// Cargo.toml: axum, hmac, sha2, hex, subtle
use axum::{body::Bytes, http::{HeaderMap, StatusCode}, routing::post, Router};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use std::time::{SystemTime, UNIX_EPOCH};
use subtle::ConstantTimeEq;

type HmacSha256 = Hmac<Sha256>;
const MAX_AGE_SECONDS: u64 = ${REPLAY_WINDOW_SECONDS};
const MAX_PAYLOAD_BYTES: usize = ${MAX_PAYLOAD_BYTES};

fn verify_scripe_signature(
    raw_body: &[u8],
    sig_header: &str,
    ts_header: &str,
    secret: &str,
) -> bool {
    if sig_header.is_empty() || ts_header.is_empty() {
        return false;
    }
    if !ts_header.bytes().all(|b| b.is_ascii_digit()) {
        return false;
    }
    let Ok(ts) = ts_header.parse::<i64>() else {
        return false;
    };
    let Ok(now) = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64) else {
        return false;
    };
    if now.abs_diff(ts) > MAX_AGE_SECONDS {
        return false;
    }

    // Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
    let Ok(mut mac) = HmacSha256::new_from_slice(secret.as_bytes()) else {
        return false;
    };
    mac.update(ts_header.as_bytes());
    mac.update(b".");
    mac.update(raw_body);
    let expected = format!("sha256={}", hex::encode(mac.finalize().into_bytes()));

    // Constant-time match across comma-separated dual signatures (24h grace window)
    sig_header.split(',').any(|part| {
        let candidate = part.trim().to_ascii_lowercase();
        candidate.len() == expected.len()
            && bool::from(candidate.as_bytes().ct_eq(expected.as_bytes()))
    })
}

async fn webhook(headers: HeaderMap, raw_body: Bytes) -> StatusCode {
    let Ok(secret) = std::env::var("${ENV_VAR}") else {
        return StatusCode::INTERNAL_SERVER_ERROR;
    };
    if secret.is_empty() {
        return StatusCode::INTERNAL_SERVER_ERROR;
    }
    if raw_body.len() > MAX_PAYLOAD_BYTES {
        return StatusCode::PAYLOAD_TOO_LARGE;
    }
    let sig = headers.get("${WEBHOOK_SIGNATURE_HEADER}").and_then(|v| v.to_str().ok()).unwrap_or("");
    let ts = headers.get("${WEBHOOK_TIMESTAMP_HEADER}").and_then(|v| v.to_str().ok()).unwrap_or("");
    if !verify_scripe_signature(&raw_body, sig, ts, &secret) {
        return StatusCode::UNAUTHORIZED;
    }
    // Parse JSON AFTER verification; deduplicate by event ID and enqueue async work
    StatusCode::OK
}

pub fn router() -> Router {
    Router::new().route("/webhook", post(webhook))
}
// Configured target: ${targetUrl}`;
}

export function buildJavaSnippet(targetUrl: string): string {
  return `// .env / config (NEVER hardcode secrets or paste live secrets into AI chat)
// ${ENV_VAR}=${PLACEHOLDER_SECRET}
//
// Spring Boot 3+ / Java 17+ — keep parameter type byte[] so JSON is never re-serialized
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScripeWebhookController {
    private static final long MAX_AGE_SECONDS = ${REPLAY_WINDOW_SECONDS};
    private static final int MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES};

    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
        @RequestBody byte[] rawBody,
        @RequestHeader(value = "${WEBHOOK_SIGNATURE_HEADER}", defaultValue = "") String sigHeader,
        @RequestHeader(value = "${WEBHOOK_TIMESTAMP_HEADER}", defaultValue = "") String tsHeader
    ) {
        String secret = System.getenv("${ENV_VAR}");
        if (secret == null || secret.isEmpty()) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
        if (rawBody.length > MAX_PAYLOAD_BYTES) {
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).build();
        }
        if (!verifyScripeSignature(rawBody, sigHeader, tsHeader, secret)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        // Parse AFTER verification; deduplicate by event ID and enqueue async work
        return ResponseEntity.ok("{\\"received\\":true}");
    }

    private static boolean verifyScripeSignature(
        byte[] rawBody,
        String sigHeader,
        String tsHeader,
        String secret
    ) {
        if (sigHeader.isEmpty() || tsHeader.isEmpty()) return false;
        if (!tsHeader.chars().allMatch(c -> c >= '0' && c <= '9')) return false;
        long ts;
        try {
            ts = Long.parseLong(tsHeader);
        } catch (NumberFormatException ex) {
            return false;
        }
        if (Math.abs(Instant.now().getEpochSecond() - ts) > MAX_AGE_SECONDS) return false;

        try {
            // Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            mac.update((tsHeader + ".").getBytes(StandardCharsets.UTF_8));
            byte[] expected = ("sha256=" + HexFormat.of().formatHex(mac.doFinal(rawBody)))
                .getBytes(StandardCharsets.UTF_8);

            // Constant-time match across comma-separated dual signatures (24h grace window)
            for (String part : sigHeader.split(",")) {
                byte[] candidate = part.trim().toLowerCase(Locale.ROOT)
                    .getBytes(StandardCharsets.UTF_8);
                if (MessageDigest.isEqual(candidate, expected)) return true;
            }
            return false;
        } catch (GeneralSecurityException ex) {
            return false;
        }
    }
}
// Configured target: ${targetUrl}`;
}

export function buildPhpSnippet(targetUrl: string): string {
  return `<?php
// .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
// ${ENV_VAR}=${PLACEHOLDER_SECRET}
declare(strict_types=1);

const MAX_AGE_SECONDS = ${REPLAY_WINDOW_SECONDS};
const MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES};

function verifyScripeSignature(
    string $rawBody,
    string $sigHeader,
    string $tsHeader,
    string $secret
): bool {
    if ($sigHeader === '' || preg_match('/\\A[0-9]+\\z/', $tsHeader) !== 1) {
        return false;
    }
    $ts = filter_var($tsHeader, FILTER_VALIDATE_INT);
    if ($ts === false || abs(time() - $ts) > MAX_AGE_SECONDS) {
        return false;
    }

    // Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
    $expected = 'sha256=' . hash_hmac('sha256', $tsHeader . '.' . $rawBody, $secret);

    // Constant-time match across comma-separated dual signatures (24h grace window)
    foreach (explode(',', $sigHeader) as $part) {
        if (hash_equals($expected, strtolower(trim($part)))) {
            return true;
        }
    }
    return false;
}

$secret = getenv('${ENV_VAR}');
if ($secret === false || $secret === '') {
    http_response_code(500);
    exit;
}

// Read raw unparsed bytes bounded to 64 KB + 1 to detect oversized payloads
$rawBody = file_get_contents('php://input', false, null, 0, MAX_PAYLOAD_BYTES + 1);
if ($rawBody === false || strlen($rawBody) > MAX_PAYLOAD_BYTES) {
    http_response_code(413);
    exit;
}

$sigHeader = $_SERVER['HTTP_X_WEBHOOK_SIGNATURE'] ?? '';
$tsHeader = $_SERVER['HTTP_X_WEBHOOK_TIMESTAMP'] ?? '';
if (!verifyScripeSignature($rawBody, $sigHeader, $tsHeader, $secret)) {
    http_response_code(401);
    exit;
}

// Parse AFTER verification; deduplicate by event ID and enqueue async work
$event = json_decode($rawBody, true);
http_response_code(200);
echo json_encode(['received' => true]);
// Headers: ${WEBHOOK_SIGNATURE_HEADER}, ${WEBHOOK_TIMESTAMP_HEADER}
// Configured target: ${targetUrl}`;
}

export function buildRubySnippet(targetUrl: string): string {
  return `# .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
# ${ENV_VAR}=${PLACEHOLDER_SECRET}
require "json"
require "openssl"
require "sinatra"

MAX_AGE_SECONDS = ${REPLAY_WINDOW_SECONDS}
MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES}

def verify_scripe_signature(raw_body, sig_header, ts_header, secret)
  return false if sig_header.empty? || !/\\A[0-9]+\\z/.match?(ts_header)

  ts = ts_header.to_i
  return false if (Time.now.to_i - ts).abs > MAX_AGE_SECONDS

  # Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
  digest = OpenSSL::HMAC.hexdigest("SHA256", secret, "#{ts_header}.#{raw_body}")
  expected = "sha256=#{digest}"

  # Constant-time match across comma-separated dual signatures (24h grace window)
  sig_header.split(",").any? do |part|
    candidate = part.strip.downcase
    candidate.bytesize == expected.bytesize &&
      OpenSSL.fixed_length_secure_compare(candidate, expected)
  end
end

post "/webhook" do
  secret = ENV["${ENV_VAR}"].to_s
  halt 500 if secret.empty?

  # Read raw unparsed bytes bounded to 64 KB + 1 to detect oversized payloads
  request.body.rewind
  raw_body = request.body.read(MAX_PAYLOAD_BYTES + 1) || ""
  halt 413 if raw_body.bytesize > MAX_PAYLOAD_BYTES

  sig_header = request.env["HTTP_X_WEBHOOK_SIGNATURE"].to_s
  ts_header = request.env["HTTP_X_WEBHOOK_TIMESTAMP"].to_s
  halt 401 unless verify_scripe_signature(raw_body, sig_header, ts_header, secret)

  # Parse AFTER verification; deduplicate by event ID and enqueue async work
  _event = JSON.parse(raw_body)
  content_type :json
  { received: true }.to_json
end
# Headers: ${WEBHOOK_SIGNATURE_HEADER}, ${WEBHOOK_TIMESTAMP_HEADER}
# Configured target: ${targetUrl}`;
}
