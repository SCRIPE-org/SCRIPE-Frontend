import { AxiosError, AxiosHeaders, type AxiosInstance, type AxiosResponse } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiService } from "@core/services/api.service";
import { useSudoStore } from "@core/store/useSudoStore";
import { ApiKeyService } from "./ApiKeyService";
import { ApiKeyDetailService } from "./ApiKeyDetailService";

type Outcome = 200 | 401 | 403 | 409 | 503 | "network";

function transport(
  first: Outcome,
  errorBody: object = { code: "idempotency.non_replayable_secret" },
) {
  const api = new ApiService("/api");
  const refresh = vi.fn(async () => "refreshed");
  api.setRefreshHandler(refresh);
  const elevate = vi
    .spyOn(useSudoStore.getState(), "requestElevation")
    .mockResolvedValue("elevated");
  const requests: { key: unknown; nonce: unknown }[] = [];
  const { axiosInstance } = api as unknown as { axiosInstance: AxiosInstance };
  axiosInstance.defaults.adapter = async (config) => {
    const headers = AxiosHeaders.from(config.headers);
    requests.push({ key: headers.get("Idempotency-Key"), nonce: headers.get("X-Request-Nonce") });
    const status = requests.length === 1 ? first : 200;
    if (status === "network") throw new AxiosError("Offline", AxiosError.ERR_NETWORK, config);

    const response: AxiosResponse = {
      config,
      status,
      statusText: String(status),
      headers: new AxiosHeaders(),
      data: { id: "record" },
    };
    if (status === 200) return response;
    if (status === 403) response.data = { errorCode: "Identity.SudoRequired" };
    if (status === 409 || status === 503) response.data = errorBody;
    throw new AxiosError("Request failed", undefined, config, undefined, response);
  };
  return { api, requests, refresh, elevate };
}

afterEach(() => {
  vi.restoreAllMocks();
});

it("preserves the confirmed quota refusal without replaying creation", async () => {
  const details = { statusCode: 503, errorCode: "ApiKey.QuotaUnavailable" };
  const { api, requests } = transport(503, details);
  await expect(
    new ApiKeyService(api).create({ name: "Example", scopes: "read", expiryDays: null }),
  ).rejects.toMatchObject({ status: 503, details });
  expect(requests).toHaveLength(1);
});

it("preserves the typed retirement conflict without repeating rotation", async () => {
  const details = { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" };
  const { api, requests } = transport(409, details);
  await expect(new ApiKeyDetailService(api).rotate("record")).rejects.toMatchObject({
    status: 409,
    details,
  });
  expect(requests).toHaveLength(1);
});

describe.each([
  {
    action: "create",
    issue: (api: ApiService) =>
      new ApiKeyService(api).create({ name: "Example", scopes: "read", expiryDays: null }),
  },
  { action: "rotate", issue: (api: ApiService) => new ApiKeyDetailService(api).rotate("record") },
])("API key $action transport", ({ issue }) => {
  it("assigns distinct intent keys to two explicit actions with identical input", async () => {
    const { api, requests } = transport(200);
    await issue(api);
    await issue(api);
    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.key).toEqual(expect.any(String));
      expect(request.key).toMatch(/\S/);
      expect(request.key).not.toBe(request.nonce);
    }
    expect(requests[0].key).not.toBe(requests[1].key);
  });

  it.each([401, 403] as const)(
    "reuses the intent and renews the nonce after %i",
    async (status) => {
      const { api, requests, refresh, elevate } = transport(status);
      await issue(api);
      expect(refresh).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
      expect(elevate).toHaveBeenCalledTimes(status === 403 ? 1 : 0);
      expect(requests).toHaveLength(2);
      expect(requests[0].key).toMatch(/\S/);
      expect(requests[1].key).toBe(requests[0].key);
      for (const request of requests) expect(request.nonce).toMatch(/\S/);
      expect(requests[0].nonce).not.toBe(requests[1].nonce);
    },
  );

  it.each([409, 503, "network"] as const)("does not retry after %s", async (status) => {
    const { api, requests, refresh, elevate } = transport(status);
    const result = issue(api);
    if (status === "network") {
      await expect(result).rejects.toMatchObject({ code: AxiosError.ERR_NETWORK });
    } else if (status === 409) {
      await expect(result).rejects.toMatchObject({
        status,
        details: { code: "idempotency.non_replayable_secret" },
      });
    } else {
      await expect(result).rejects.toMatchObject({ status });
    }
    expect(requests).toHaveLength(1);
    expect(requests[0].key).toMatch(/\S/);
    expect(refresh).not.toHaveBeenCalled();
    expect(elevate).not.toHaveBeenCalled();
  });
});

describe("caller-scoped idempotency keys across API key mutations", () => {
  it.each([
    {
      action: "create",
      send: (api: ApiService, key: string) =>
        new ApiKeyService(api).create({ name: "Example", scopes: "read", expiryDays: null }, key),
    },
    {
      action: "revoke",
      send: (api: ApiService, key: string) => new ApiKeyService(api).revoke("record", key),
    },
    {
      action: "update",
      send: (api: ApiService, key: string) =>
        new ApiKeyDetailService(api).update("record", { name: "Updated" }, key),
    },
    {
      action: "rotate",
      send: (api: ApiService, key: string) => new ApiKeyDetailService(api).rotate("record", key),
    },
    {
      action: "deletePermanently",
      send: (api: ApiService, key: string) =>
        new ApiKeyDetailService(api).deletePermanently("record", key),
    },
  ])("preserves caller-supplied key across 401 retry for $action", async ({ send }) => {
    const callerKey = "caller-intent-1234";
    const { api, requests, refresh } = transport(401);
    await send(api, callerKey);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(2);
    expect(requests[0].key).toBe(callerKey);
    expect(requests[1].key).toBe(callerKey);
    expect(requests[0].nonce).not.toBe(requests[1].nonce);
  });

  it("generates distinct fallback keys when omitted on revoke, update, and delete", async () => {
    const { api, requests } = transport(200);
    await new ApiKeyService(api).revoke("record");
    await new ApiKeyDetailService(api).update("record", { name: "Updated" });
    await new ApiKeyDetailService(api).deletePermanently("record");
    expect(requests).toHaveLength(3);
    expect(new Set(requests.map((r) => r.key)).size).toBe(3);
    for (const request of requests) expect(request.key).toMatch(/\S/);
  });
});
