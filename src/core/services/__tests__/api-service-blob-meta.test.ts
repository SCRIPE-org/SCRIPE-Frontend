import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { ApiService, buildRequestSecurityHeaders } from "../api.service";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import { STORAGE_KEYS } from "@core/config/storage-keys";

describe("ApiService getBlobWithMeta & postBlobWithMeta", () => {
  let service: ApiService;
  let adapterMock: ReturnType<typeof vi.fn<AxiosAdapter>>;

  beforeEach(() => {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, "ar");
    service = new ApiService("/api");
    service.setAuthToken("token-initial");
    service.setTenantContext("enc-tenant-99");
    adapterMock = vi.fn<AxiosAdapter>();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (service as any).axiosInstance.defaults.adapter = adapterMock;
  });

  afterEach(() => {
    service.clearTokens();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("extracts RFC 5987 filename and contentType while forwarding auth, tenant, and language headers", async () => {
    const payload = new Blob(["csv-bytes"], { type: "text/csv" });
    adapterMock.mockImplementation(async (config: InternalAxiosRequestConfig) => ({
      data: payload,
      status: 200,
      statusText: "OK",
      headers: {
        "content-disposition":
          "attachment; filename=\"fallback.csv\"; filename*=UTF-8''%D8%AA%D9%82%D8%B1%D9%8A%D8%B1.csv",
        "content-type": "text/csv; charset=utf-8",
      },
      config,
    }));

    const result = await service.getBlobWithMeta("/v1/compliance/reports/1/download", {
      params: { format: "csv" },
    });

    expect(result.blob).toBe(payload);
    expect(result.filename).toBe("تقرير.csv");
    expect(result.contentType).toBe("text/csv; charset=utf-8");

    const sentConfig = adapterMock.mock.calls[0][0];
    expect(sentConfig.responseType).toBe("blob");
    expect(sentConfig.params).toEqual({ format: "csv" });
    expect(sentConfig.headers.Authorization).toBe("Bearer token-initial");
    expect(sentConfig.headers["X-Tenant-Context"]).toBe("enc-tenant-99");
    expect(sentConfig.headers["Accept-Language"]).toBeTruthy();
  });

  it("supports postBlobWithMeta with stripped path-traversal filename and mutating headers", async () => {
    const payload = new Blob(["xlsx-bytes"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    adapterMock.mockImplementation(async (config: InternalAxiosRequestConfig) => ({
      data: payload,
      status: 200,
      statusText: "OK",
      headers: {
        "content-disposition": 'attachment; filename="../../outside/athletes-export.xlsx"',
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
      config,
    }));

    const result = await service.postBlobWithMeta("/v1/data-exchange/export", {
      entityKey: "athlete",
      format: "xlsx",
    });

    expect(result.blob).toBe(payload);
    expect(result.filename).toBe("athletes-export.xlsx");
    expect(result.contentType).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    const sentConfig = adapterMock.mock.calls[0][0];
    expect(sentConfig.method).toBe("post");
    expect(sentConfig.headers["X-Request-Nonce"]).toBeTruthy();
    expect(sentConfig.headers["X-Request-Timestamp"]).toBeTruthy();
  });

  it("refreshes expired access token on 401 and replays getBlobWithMeta seamlessly", async () => {
    const payload = new Blob(["pdf-bytes"], { type: "application/pdf" });
    const refreshHandler = vi.fn().mockImplementation(async () => {
      service.setAuthToken("token-refreshed");
      return "token-refreshed";
    });
    service.setRefreshHandler(refreshHandler);

    let callCount = 0;
    adapterMock.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      callCount += 1;
      if (callCount === 1) {
        throw Object.assign(new Error("Unauthorized"), {
          isAxiosError: true,
          config,
          response: {
            status: 401,
            statusText: "Unauthorized",
            headers: {},
            config,
            data: new Blob(['{"message":"Expired"}'], { type: "application/json" }),
          },
        });
      }
      return {
        data: payload,
        status: 200,
        statusText: "OK",
        headers: {
          "content-disposition": 'attachment; filename="audit.pdf"',
          "content-type": "application/pdf",
        },
        config,
      };
    });

    const result = await service.getBlobWithMeta("/v1/compliance/reports/1/download");

    expect(refreshHandler).toHaveBeenCalledTimes(1);
    expect(adapterMock).toHaveBeenCalledTimes(2);
    expect(adapterMock.mock.calls[1][0].headers.Authorization).toBe("Bearer token-refreshed");
    expect(result.filename).toBe("audit.pdf");
    expect(result.blob).toBe(payload);
  });

  it("preserves DownloadInterceptedError on external abort for getBlobWithMeta", async () => {
    adapterMock.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      throw Object.assign(new Error("Network Error"), {
        isAxiosError: true,
        code: "ERR_NETWORK",
        config,
      });
    });

    await expect(
      service.getBlobWithMeta("/v1/compliance/reports/1/download"),
    ).rejects.toBeInstanceOf(DownloadInterceptedError);
  });
});

it("tracks same-tab document language changes without requiring storage events", () => {
  const html = document.documentElement;
  const original = html.lang;
  try {
    for (const lang of ["en", "ar", "en"]) {
      html.lang = lang;
      expect(buildRequestSecurityHeaders()["Accept-Language"]).toBe(lang);
    }
  } finally {
    html.lang = original;
  }
});
