import { getActivePrincipalKey, setActivePrincipalKey } from "@core/common/active-principal";
import { recordRefreshSuccess } from "@core/auth/session-refresh-coordinator";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import type { InternalAxiosRequestConfig } from "axios";
import { AxiosError, AxiosHeaders, type AxiosInstance } from "axios";
import { describe, expect, it, vi } from "vitest";
import { ApiService } from "../api.service";

describe("API mutation tenant scope", () => {
  it.each([401, 503])("does not replay a write across a tenant change after %i", async (status) => {
    const service = new ApiService("/api");
    service.setTenantContext("tenant-a");
    const sent: unknown[] = [];
    const client = (service as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
    service.setRefreshHandler(async () => {
      service.setTenantContext("tenant-b");
      return "rotated";
    });
    client.defaults.adapter = async (config) => {
      sent.push(config.headers.get("X-Tenant-Context"));
      const response = {
        config,
        headers: new AxiosHeaders(),
        statusText: "",
        status: 200,
        data: { ok: true },
      };
      if (sent.length === 1) {
        if (status === 503) service.setTenantContext("tenant-b");
        throw new AxiosError("Failed", AxiosError.ERR_BAD_RESPONSE, config, undefined, {
          ...response,
          status,
        });
      }
      return response;
    };
    const result = service.postWithRetry("/operations", { value: 1 }, undefined, {
      idempotencyKey: "intent-a",
    });
    await expect(result).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(sent).toEqual(["tenant-a"]);
    expect(service.getTenantContext()).toBe("tenant-b");
  });
});
it("reads the current language for public and authenticated calls after same-tab changes", async () => {
  const service = new ApiService("/api");
  const clients = service as unknown as {
    axiosInstance: AxiosInstance;
    axiosPublic: AxiosInstance;
  };
  const seen: unknown[] = [];
  const html = document.documentElement;
  const original = html.getAttribute("lang");
  let stored = "en";
  vi.mocked(localStorage.getItem).mockImplementation((key) =>
    key === STORAGE_KEYS.LANGUAGE ? stored : null,
  );
  try {
    for (const client of [clients.axiosInstance, clients.axiosPublic]) {
      client.defaults.adapter = async (config) => {
        seen.push(config.headers.get("Accept-Language"));
        return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
      };
    }
    for (const language of ["ar", "en"]) {
      html.lang = language;
      stored = language === "ar" ? "en" : "ar";
      await service.get("/example");
      await service.getPublic("/example");
    }
    // The startup path has no selected document language yet.
    html.removeAttribute("lang");
    stored = "ar";
    await service.get("/example");
    await service.getPublic("/example");
    vi.mocked(localStorage.getItem).mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    await service.get("/example");
    await service.getPublic("/example");
    expect(seen).toEqual(["ar", "ar", "en", "en", "ar", "ar", "en", "en"]);
  } finally {
    vi.mocked(localStorage.getItem).mockReset();
    if (original === null) html.removeAttribute("lang");
    else html.lang = original;
  }
});

it("rejects a queued mutation if tenant scope changes before the first interceptor", async () => {
  const service = new ApiService("/api");
  const client = (service as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    headers: new AxiosHeaders(),
    status: 200,
    statusText: "OK",
    data: {},
  }));
  client.defaults.adapter = adapter;
  service.setTenantContext("a");
  const result = service.put("/operations", {});
  service.setTenantContext("b");
  await expect(result).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
  expect(adapter).not.toHaveBeenCalled();
});

it("does not clear the replacement tenant when a prior context is rejected", async () => {
  const service = new ApiService("/api");
  service.setTenantContext("tenant-a");
  const client = (service as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
  client.defaults.adapter = async (config) => {
    service.setTenantContext("tenant-b");
    throw new AxiosError("Forbidden", AxiosError.ERR_BAD_REQUEST, config, undefined, {
      config,
      headers: new AxiosHeaders(),
      status: 403,
      statusText: "Forbidden",
      data: { error: "TENANT_CONTEXT_FORBIDDEN" },
    });
  };
  await expect(service.get("/records")).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
  expect(service.getTenantContext()).toBe("tenant-b");
});
it("ignores a workspace rejection from a replaced principal in the same tenant", async () => {
  const previous = getActivePrincipalKey();
  const service = new ApiService("/api");
  service.setTenantContext("tenant-a");
  const client = (service as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
  try {
    setActivePrincipalKey("v2:user:tenant-a:first");
    client.defaults.adapter = async (config) => {
      setActivePrincipalKey("v2:user:tenant-a:replacement");
      throw new AxiosError("Forbidden", AxiosError.ERR_BAD_REQUEST, config, undefined, {
        config,
        headers: new AxiosHeaders(),
        status: 403,
        statusText: "Forbidden",
        data: { error: "TENANT_CONTEXT_OUT_OF_SCOPE" },
      });
    };
    await expect(service.get("/records")).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    expect(service.getTenantContext()).toBe("tenant-a");
  } finally {
    setActivePrincipalKey(previous);
  }
});

it("does not fetch a different tenant's record following a 204 write", async () => {
  const service = new ApiService("/api");
  service.setTenantContext("tenant-a");
  const client = (service as unknown as { axiosInstance: AxiosInstance }).axiosInstance;
  const seen: string[] = [];
  client.defaults.adapter = async (config) => {
    seen.push(config.method ?? "");
    service.setTenantContext("tenant-b");
    return { config, headers: new AxiosHeaders(), status: 204, statusText: "", data: "" };
  };
  await expect(service.putWithRefresh("/records/1", {})).rejects.toMatchObject({
    code: "SESSION_SUPERSEDED",
  });
  expect(seen).toEqual(["put"]);
});
it("stops retries during backoff even when the user returns to the original tenant", async () => {
  vi.useFakeTimers();
  try {
    const service = new ApiService("/api");
    service.setTenantContext("tenant-a");
    const get = vi
      .spyOn(service, "get")
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValueOnce({});
    const result = service.getWithRetry("/records");
    const assertion = expect(result).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
    await vi.advanceTimersByTimeAsync(1);
    service.setTenantContext("tenant-b");
    service.setTenantContext("tenant-a");
    await vi.advanceTimersByTimeAsync(2000);
    await assertion;
    expect(get).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
it("honors Retry-After when the same tenant context is reapplied", async () => {
  vi.useFakeTimers();
  try {
    const service = new ApiService("/api");
    service.setTenantContext("tenant-a");
    const get = vi
      .spyOn(service, "get")
      .mockRejectedValueOnce({ status: 503, retryAfterMs: 5000 })
      .mockResolvedValueOnce("ok");
    const result = service.getWithRetry("/records");
    service.setTenantContext("tenant-a");
    await vi.advanceTimersByTimeAsync(4999);
    expect(get).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe("ok");
    expect(get).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
it("keeps a canceled public refresh transient when the abort reason is a string", async () => {
  const service = new ApiService("/api");
  const controller = new AbortController();
  const client = (service as unknown as { axiosPublic: AxiosInstance }).axiosPublic;
  client.defaults.adapter = async (config) => {
    controller.abort("timeout");
    return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
  };
  await expect(
    service.postPublic("/auth/user/refresh", {}, controller.signal),
  ).rejects.toMatchObject({ name: "TransientSessionRefreshError" });
});

describe("public session probe timeout and abort classification", () => {
  it.each([
    "/v1/auth/user/refresh",
    "/v1/auth/user/principal",
    "/v1/auth/customer-account/refresh",
    "/v1/auth/customer-account/refresh?source=boot",
    "/v1/customer-accounts/current",
    "/v1/customer-accounts/current?expand=profile",
  ])("applies 15s default timeout and transient abort classification to %s", async (url) => {
    const service = new ApiService("/api");
    const client = (service as unknown as { axiosPublic: AxiosInstance }).axiosPublic;
    let seenTimeout: number | undefined;
    client.defaults.adapter = async (config) => {
      seenTimeout = config.timeout;
      return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
    };
    await service.getPublic(url);
    expect(seenTimeout).toBe(15_000);

    const controller = new AbortController();
    client.defaults.adapter = async (config) => {
      controller.abort("timeout");
      return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
    };
    await expect(service.postPublic(url, {}, controller.signal)).rejects.toMatchObject({
      name: "TransientSessionRefreshError",
    });
  });

  it.each([
    "/v1/auth/retired/refresh",
    "/v1/auth/retired/principal",
    "/v1/auth/customer-account/principal",
    "/v1/auth/customer-account/login",
    "/v1/auth/user/refresh-other",
    "/v1/customer-accounts/current-other",
  ])("does not treat legacy or non-probe path %s as a session probe", async (url) => {
    const service = new ApiService("/api");
    const client = (service as unknown as { axiosPublic: AxiosInstance }).axiosPublic;
    let seenTimeout: number | undefined = -1;
    client.defaults.adapter = async (config) => {
      seenTimeout = config.timeout;
      return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
    };
    await service.getPublic(url);
    expect(seenTimeout).toBe(0);

    const controller = new AbortController();
    client.defaults.adapter = async (config) => {
      controller.abort("timeout");
      return { config, headers: new AxiosHeaders(), status: 200, statusText: "OK", data: {} };
    };
    await expect(service.postPublic(url, {}, controller.signal)).rejects.toMatchObject({
      name: "CanceledError",
      code: "ERR_CANCELED",
    });
  });
});

describe("API response ownership", () => {
  function fixture() {
    const service = new ApiService("/api");
    const clients = service as unknown as {
      axiosInstance: AxiosInstance;
      axiosPublic: AxiosInstance;
    };
    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const mutations: unknown[] = [];
    for (const client of [clients.axiosInstance, clients.axiosPublic]) {
      client.defaults.adapter = async (config) => {
        const url = config.url;
        if (url === "/held") {
          started.resolve();
          await release.promise;
        }
        if (url === "/mutation") mutations.push(config.headers.get("X-CSRF-Token"));
        const marker =
          url === "/held"
            ? "old-response"
            : url === "/login"
              ? "anonymous-login"
              : "active-response";
        return {
          config,
          data: { marker },
          headers: new AxiosHeaders({ "x-csrf-token": marker }),
          status: 200,
          statusText: "OK",
        };
      };
    }
    return { service, started, release, mutations };
  }

  it.each([
    ["authenticated", "family"],
    ["authenticated", "generation"],
    ["authenticated", "tenant"],
    ["public", "family"],
    ["public", "generation"],
    ["public", "tenant"],
  ])(
    "discards a late %s success after a %s change before adopting its CSRF marker",
    async (kind, change) => {
      const original = getActivePrincipalKey();
      try {
        const { service, started, release, mutations } = fixture();
        setActivePrincipalKey("v2:user:t-1:actor");
        service.setTenantContext("tenant-a");
        const previous = kind === "public" ? service.getPublic("/held") : service.get("/held");
        await started.promise;
        if (change === "family") setActivePrincipalKey("v2:customer_account:t-1:actor");
        if (change === "generation") recordRefreshSuccess();
        if (change === "tenant") {
          service.setTenantContext("tenant-b");
          service.setTenantContext("tenant-a");
        }
        await service.get("/current");
        release.resolve();
        const [outcome] = await Promise.allSettled([previous]);
        await service.post("/mutation", {});
        expect(mutations).toEqual(["active-response"]);
        expect(outcome).toMatchObject({
          status: "rejected",
          reason: { code: "SESSION_SUPERSEDED" },
        });
      } finally {
        setActivePrincipalKey(original);
      }
    },
  );

  it.each([
    ["authenticated", "generation", "queued"],
    ["authenticated", "family", "queued"],
    ["public", "generation", "queued"],
    ["public", "family", "queued"],
    ["authenticated", "generation", "intercepted"],
    ["authenticated", "family", "intercepted"],
    ["public", "generation", "intercepted"],
    ["public", "family", "intercepted"],
  ])("never sends the %s mutation after a %s change while %s", async (kind, change, stage) => {
    const original = getActivePrincipalKey();
    try {
      const { service, mutations } = fixture();
      setActivePrincipalKey("v2:user:t-1:actor");
      const sent =
        kind === "public" ? service.postPublic("/mutation", {}) : service.post("/mutation", {});
      if (stage === "intercepted") await Promise.resolve();
      if (change === "family") setActivePrincipalKey("v2:customer_account:t-1:actor");
      else recordRefreshSuccess();
      await expect(sent).rejects.toMatchObject({ code: "SESSION_SUPERSEDED" });
      expect(mutations).toEqual([]);
    } finally {
      setActivePrincipalKey(original);
    }
  });

  it("seeds a login while anonymous and rotates the same session's marker normally", async () => {
    const original = getActivePrincipalKey();
    try {
      const { service, mutations } = fixture();
      setActivePrincipalKey(null);
      await service.postPublic("/login", {});
      setActivePrincipalKey("v2:user:t-1:actor");
      recordRefreshSuccess();
      await service.post("/mutation", {});
      await service.get("/current");
      await service.post("/mutation", {});
      expect(mutations).toEqual(["anonymous-login", "active-response"]);
    } finally {
      setActivePrincipalKey(original);
    }
  });
});
