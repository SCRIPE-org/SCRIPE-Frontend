import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface AuthenticatedTenantSession {
  identifier: string;
  accessToken: string;
  tenantId: string | null;
  tenantName: string | null;
}

export interface CrossTenantEndpointSpec {
  name: string;
  method?: HttpMethod;
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  expectedStatuses?: number[];
}

export interface CrossTenantForeignResourceSpec {
  name: string;
  method?: HttpMethod;
  /** Path template containing `{id}` placeholder, e.g. `/api/v1/academy/athletes/{id}` */
  pathTemplate: string;
  foreignResourceId: string;
  body?: unknown;
  headers?: Record<string, string>;
  expectedStatuses?: number[];
}

export interface CrossTenantMatrixConfig {
  apiBaseUrl?: string;
  request?: APIRequestContext;
  callerToken: string;
  foreignTenantContexts: Array<{ label: string; tenantContext: string }>;
  baselineChecks?: CrossTenantEndpointSpec[];
  unauthenticatedChecks?: CrossTenantEndpointSpec[];
  crossTenantHeaderTargets?: CrossTenantEndpointSpec[];
  foreignResourceChecks?: CrossTenantForeignResourceSpec[];
  invalidWireIdChecks?: CrossTenantEndpointSpec[];
}

export interface CrossTenantScenarioResult {
  category:
    | "baseline"
    | "unauthenticated"
    | "cross-tenant-header"
    | "foreign-resource"
    | "invalid-wire-id";
  name: string;
  method: HttpMethod;
  path: string;
  actualStatus: number;
  expectedStatuses: number[];
  passed: boolean;
  responseSnippet: string;
}

export interface CrossTenantMatrixReport {
  apiBaseUrl: string;
  total: number;
  passedCount: number;
  failedCount: number;
  allPassed: boolean;
  results: CrossTenantScenarioResult[];
}

const MUTATING_METHODS = new Set<HttpMethod>(["POST", "PUT", "PATCH", "DELETE"]);

export function resolveCrossTenantApiBaseUrl(explicitBaseUrl?: string): string {
  const raw =
    explicitBaseUrl ||
    process.env.PLAYWRIGHT_API_URL ||
    process.env.E2E_API_URL ||
    "http://127.0.0.1:5035";
  return raw.replace(/\/+$/, "");
}

export function buildReplaySafeHeaders(options: {
  accessToken?: string | null;
  method?: HttpMethod;
  extraHeaders?: Record<string, string>;
}): Record<string, string> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.accessToken) {
    headers["Authorization"] = `Bearer ${options.accessToken}`;
  }

  if (MUTATING_METHODS.has(method)) {
    headers["X-Request-Timestamp"] = Date.now().toString();
    headers["X-Request-Nonce"] = randomUUID();
  }

  if (options.extraHeaders) {
    for (const [key, value] of Object.entries(options.extraHeaders)) {
      if (value === "") {
        delete headers[key];
      } else {
        headers[key] = value;
      }
    }
  }

  return headers;
}

export function resolveForeignResourcePath(
  pathTemplate: string,
  foreignResourceId: string,
): string {
  const encoded = encodeURIComponent(foreignResourceId);
  if (pathTemplate.includes("{id}")) {
    return pathTemplate.replaceAll("{id}", encoded);
  }
  const normalizedBase = pathTemplate.replace(/\/+$/, "");
  return `${normalizedBase}/${encoded}`;
}

function unwrapEnvelope<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in (payload as Record<string, unknown>)) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

async function sendHttpRequest(options: {
  request?: APIRequestContext;
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  body?: unknown;
}): Promise<{ status: number; text: string }> {
  const { request, url, method, headers, body } = options;

  if (request) {
    const res = await request.fetch(url, {
      method,
      headers,
      data: body !== undefined ? body : undefined,
      failOnStatusCode: false,
    });
    const text = await res.text().catch(() => "");
    return { status: res.status(), text };
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text().catch(() => "");
  return { status: res.status, text };
}

export async function authenticateCrossTenantPrincipal(options: {
  apiBaseUrl?: string;
  identifier: string;
  password: string;
  isPlatformAdmin?: boolean;
  request?: APIRequestContext;
}): Promise<AuthenticatedTenantSession> {
  const apiBaseUrl = resolveCrossTenantApiBaseUrl(options.apiBaseUrl);
  if (!options.identifier || !options.password) {
    throw new Error("Identifier and password are required for cross-tenant authentication.");
  }

  const headers = buildReplaySafeHeaders({ method: "POST" });
  const { status, text } = await sendHttpRequest({
    request: options.request,
    url: `${apiBaseUrl}/api/v1/auth/admin/login`,
    method: "POST",
    headers,
    body: {
      identifier: options.identifier,
      password: options.password,
      isPlatformAdmin: Boolean(options.isPlatformAdmin),
    },
  });

  if (status < 200 || status >= 300) {
    throw new Error(`Authentication failed for '${options.identifier}' with HTTP ${status}.`);
  }

  const parsed = JSON.parse(text) as Record<string, unknown>;
  const data = unwrapEnvelope<{
    accessToken?: string;
    user?: { tenantId?: string | null; tenantName?: string | null };
    userProfile?: { tenantId?: string | null; tenantName?: string | null };
  }>(parsed);

  const accessToken = data?.accessToken ?? "";
  if (!accessToken) {
    throw new Error(
      `Authentication succeeded for '${options.identifier}' but accessToken was missing.`,
    );
  }

  const profile = data.user ?? data.userProfile;
  return {
    identifier: options.identifier,
    accessToken,
    tenantId: profile?.tenantId ?? null,
    tenantName: profile?.tenantName ?? null,
  };
}

function sanitizeSnippet(rawText: string): string {
  return rawText
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, "Bearer [REDACTED]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

export async function runCrossTenantIsolationMatrix(
  config: CrossTenantMatrixConfig,
): Promise<CrossTenantMatrixReport> {
  const apiBaseUrl = resolveCrossTenantApiBaseUrl(config.apiBaseUrl);
  const results: CrossTenantScenarioResult[] = [];

  async function executeCheck(
    category: CrossTenantScenarioResult["category"],
    spec: CrossTenantEndpointSpec,
    accessToken: string | null,
    defaultExpected: number[],
  ): Promise<void> {
    const method: HttpMethod = spec.method ?? "GET";
    const expectedStatuses = spec.expectedStatuses ?? defaultExpected;
    const headers = buildReplaySafeHeaders({
      accessToken,
      method,
      extraHeaders: spec.headers,
    });

    const { status, text } = await sendHttpRequest({
      request: config.request,
      url: `${apiBaseUrl}${spec.path}`,
      method,
      headers,
      body: spec.body,
    });

    results.push({
      category,
      name: spec.name,
      method,
      path: spec.path,
      actualStatus: status,
      expectedStatuses,
      passed: expectedStatuses.includes(status),
      responseSnippet: sanitizeSnippet(text),
    });
  }

  for (const check of config.baselineChecks ?? []) {
    await executeCheck("baseline", check, config.callerToken, [200]);
  }

  for (const check of config.unauthenticatedChecks ?? []) {
    await executeCheck("unauthenticated", check, null, [401]);
  }

  for (const foreign of config.foreignTenantContexts) {
    for (const target of config.crossTenantHeaderTargets ?? []) {
      await executeCheck(
        "cross-tenant-header",
        {
          ...target,
          name: `${target.name} [X-Tenant-Context -> ${foreign.label}]`,
          headers: {
            ...target.headers,
            "X-Tenant-Context": foreign.tenantContext,
          },
        },
        config.callerToken,
        [403],
      );
    }
  }

  for (const resourceCheck of config.foreignResourceChecks ?? []) {
    const resolvedPath = resolveForeignResourcePath(
      resourceCheck.pathTemplate,
      resourceCheck.foreignResourceId,
    );
    await executeCheck(
      "foreign-resource",
      {
        name: resourceCheck.name,
        method: resourceCheck.method ?? "GET",
        path: resolvedPath,
        body: resourceCheck.body,
        headers: resourceCheck.headers,
        expectedStatuses: resourceCheck.expectedStatuses ?? [404],
      },
      config.callerToken,
      [404],
    );
  }

  for (const wireCheck of config.invalidWireIdChecks ?? []) {
    await executeCheck("invalid-wire-id", wireCheck, config.callerToken, [400, 404, 422]);
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;

  return {
    apiBaseUrl,
    total: results.length,
    passedCount,
    failedCount,
    allPassed: failedCount === 0,
    results,
  };
}
