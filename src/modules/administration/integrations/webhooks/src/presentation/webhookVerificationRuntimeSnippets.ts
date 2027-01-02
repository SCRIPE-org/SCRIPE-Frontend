/**
 * Python, Go, and cURL signature-verification snippet builders paired with
 * `webhookVerificationSnippets.ts` (split to keep every module well under 300 lines).
 *
 * Strictly enforces raw unparsed body bytes, `X-Webhook-Signature` / `X-Webhook-Timestamp`,
 * `<= 300s` replay window, env-var-only secrets, and constant-time dual-signature matching.
 */
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../domain/entities/WebhookMetadata";

const REPLAY_WINDOW_SECONDS = 300;
const MAX_PAYLOAD_BYTES = 65536;
const ENV_VAR = "SCRIPE_WEBHOOK_SECRET";
const PLACEHOLDER_SECRET = "REPLACE_WITH_YOUR_SCRIPE_WEBHOOK_SECRET";

export function buildPythonSnippet(targetUrl: string): string {
  return `# .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
# ${ENV_VAR}=${PLACEHOLDER_SECRET}
#
# Install: pip install fastapi uvicorn
import hashlib
import hmac
import json
import os
import time
from fastapi import FastAPI, HTTPException, Request

app = FastAPI()
MAX_AGE_SECONDS = ${REPLAY_WINDOW_SECONDS}
MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES}


def verify_scripe_signature(
    raw_body: bytes,
    signature_header: str,
    timestamp_header: str,
    secret: str,
) -> bool:
    if not signature_header or not (timestamp_header.isascii() and timestamp_header.isdigit()):
        return False

    ts = int(timestamp_header)
    if abs(time.time() - ts) > MAX_AGE_SECONDS:
        return False

    # Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
    signed_payload = f"{timestamp_header}.".encode("utf-8") + raw_body
    digest = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    expected = f"sha256={digest}".encode("utf-8")

    # Constant-time UTF-8 bytes match across comma-separated dual signatures (24h grace window)
    return any(
        hmac.compare_digest(part.strip().lower().encode("utf-8"), expected)
        for part in signature_header.split(",")
    )


@app.post("/webhook")
async def webhook(request: Request):
    secret = os.environ.get("${ENV_VAR}", "")
    if not secret:
        raise HTTPException(status_code=500, detail="Missing webhook secret")

    raw_body = await request.body()
    if len(raw_body) > MAX_PAYLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Payload too large")

    valid = verify_scripe_signature(
        raw_body,
        request.headers.get("${WEBHOOK_SIGNATURE_HEADER}", ""),
        request.headers.get("${WEBHOOK_TIMESTAMP_HEADER}", ""),
        secret,
    )
    if not valid:
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    # Parse AFTER verification; deduplicate by event ID and enqueue async work
    event = json.loads(raw_body.decode("utf-8"))
    _ = event
    return {"received": True}
# Configured target: ${targetUrl}`;
}

export function buildGoSnippet(targetUrl: string): string {
  return `// .env.example (NEVER hardcode secrets or paste live secrets into AI chat)
// ${ENV_VAR}=${PLACEHOLDER_SECRET}
package main

import (
\t"crypto/hmac"
\t"crypto/sha256"
\t"encoding/hex"
\t"io"
\t"math"
\t"net/http"
\t"os"
\t"strconv"
\t"strings"
\t"time"
)

const (
\tmaxAgeSeconds   = ${REPLAY_WINDOW_SECONDS}
\tmaxPayloadBytes = 64 << 10
)

func verifyScripeSignature(rawBody []byte, sigHeader, tsHeader, secret string) bool {
\tif sigHeader == "" || tsHeader == "" {
\t\treturn false
\t}
\tts, err := strconv.ParseInt(tsHeader, 10, 64)
\tif err != nil || math.Abs(float64(time.Now().Unix()-ts)) > maxAgeSeconds {
\t\treturn false
\t}

\t// Sign raw unparsed bytes: HMAC-SHA256(secret, "{timestamp}.{rawBody}")
\tmac := hmac.New(sha256.New, []byte(secret))
\tmac.Write([]byte(tsHeader + "."))
\tmac.Write(rawBody)
\texpected := []byte("sha256=" + hex.EncodeToString(mac.Sum(nil)))

\t// Constant-time match across comma-separated dual signatures (24h grace window)
\tfor _, part := range strings.Split(sigHeader, ",") {
\t\tcandidate := []byte(strings.ToLower(strings.TrimSpace(part)))
\t\tif hmac.Equal(candidate, expected) {
\t\t\treturn true
\t\t}
\t}
\treturn false
}

func webhookHandler(w http.ResponseWriter, r *http.Request) {
\tsecret := os.Getenv("${ENV_VAR}")
\tif secret == "" {
\t\tw.WriteHeader(http.StatusInternalServerError)
\t\treturn
\t}
\tr.Body = http.MaxBytesReader(w, r.Body, maxPayloadBytes)
\trawBody, err := io.ReadAll(r.Body)
\tif err != nil {
\t\tw.WriteHeader(http.StatusRequestEntityTooLarge)
\t\treturn
\t}
\tif !verifyScripeSignature(
\t\trawBody,
\t\tr.Header.Get("${WEBHOOK_SIGNATURE_HEADER}"),
\t\tr.Header.Get("${WEBHOOK_TIMESTAMP_HEADER}"),
\t\tsecret,
\t) {
\t\tw.WriteHeader(http.StatusUnauthorized)
\t\treturn
\t}
\t// Deduplicate by event ID, enqueue async work, and return 2xx quickly
\tw.WriteHeader(http.StatusOK)
}
// Configured target: ${targetUrl}`;
}

export function buildCurlSnippet(targetUrl: string): string {
  return `# Export locally (avoid inline secrets in shell history or AI chat!)
# export ${ENV_VAR}="${PLACEHOLDER_SECRET}"
#
# Server must verify raw bytes, check ${WEBHOOK_TIMESTAMP_HEADER} drift <= ${REPLAY_WINDOW_SECONDS}s,
# and compare comma-separated ${WEBHOOK_SIGNATURE_HEADER} values in constant time
# (during 24h rotation, header sends: sha256=<current>,sha256=<previous>).

TS="$(date -u +%s)"
BODY='{"id":"evt_test_01","type":"webhook.test","data":{"ok":true}}'
SIG="$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$${ENV_VAR}" -hex | awk '{print $NF}')"

curl -i -X POST "${targetUrl}" \\
  -H "Content-Type: application/json" \\
  -H "${WEBHOOK_TIMESTAMP_HEADER}: \${TS}" \\
  -H "${WEBHOOK_SIGNATURE_HEADER}: sha256=\${SIG}" \\
  --data-raw "$BODY"`;
}
