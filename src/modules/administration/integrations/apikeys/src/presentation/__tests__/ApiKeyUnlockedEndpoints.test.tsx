import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import type { IApiService } from "@core/interfaces/api.interface";
import { ar, en } from "../../../locales";
import { ApiKeyDetailRepository } from "../../data/repositories/ApiKeyDetailRepository";
import { ApiKeyDetailService } from "../../data/services/ApiKeyDetailService";
import {
  API_KEY_DEFAULT_ERROR_REFERENCE,
  API_KEY_DEFAULT_WHOAMI_PATH,
  resolveSafeApiRelativePath,
  type ApiKeyUnlockedEndpoints,
} from "../../domain/entities/ApiKeyEndpoints";
import {
  buildApiKeyAiPrompt,
  buildApiKeySnippet,
  buildApiKeyTargetUrl,
} from "../components/apiKeyIntegrationPrompts";
import { ApiKeyUnlockedEndpointsPanel } from "../components/ApiKeyUnlockedEndpointsPanel";

const sampleData: ApiKeyUnlockedEndpoints = {
  canonicalApiBaseUrl: "https://api.scripe.example/api",
  whoamiPath: API_KEY_DEFAULT_WHOAMI_PATH,
  openApiSpecPath: "/swagger/v1/swagger.json",
  isScopesRestricted: false,
  totalUnlockedCount: 2,
  endpoints: [
    {
      method: "GET",
      path: "/api/v1/integrations/connect/whoami",
      module: "Integrations",
      requiredScope: null,
      summary: "Verify X-API-Key identity",
    },
    {
      method: "GET",
      path: "/api/v1/bookings",
      module: "Bookings",
      requiredScope: "bookings.read",
      summary: "List bookings",
    },
  ],
  errorReference: API_KEY_DEFAULT_ERROR_REFERENCE,
};

describe("API key unlocked endpoints discovery", () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  it("fetches and sanitizes unlocked endpoints through Service and Repository", async () => {
    const get = vi.fn().mockResolvedValue({
      ...sampleData,
      whoamiPath: "//evil.example/steal",
      openApiSpecPath: "/../secret",
    });
    const service = new ApiKeyDetailService({ get } as unknown as IApiService);
    const repo = new ApiKeyDetailRepository(service);
    const result = await repo.getUnlockedEndpoints("enc-id-1");
    expect(get).toHaveBeenCalledWith("/v1/integrations/apikeys/enc-id-1/endpoints");
    expect(result.whoamiPath).toBe(API_KEY_DEFAULT_WHOAMI_PATH);
    expect(result.openApiSpecPath).toBe("/swagger/v1/swagger.json");
    expect(resolveSafeApiRelativePath("http://evil.test", "/safe")).toBe("/safe");
  });

  it("builds real whoami target URL without duplicating /api across snippets and AI prompts", () => {
    const target = buildApiKeyTargetUrl(
      "https://api.scripe.example/api",
      API_KEY_DEFAULT_WHOAMI_PATH,
    );
    expect(target).toBe("https://api.scripe.example/api/v1/integrations/connect/whoami");
    const curl = buildApiKeySnippet("curl", {
      baseUrl: "https://api.scripe.example/api",
      whoamiPath: API_KEY_DEFAULT_WHOAMI_PATH,
    });
    expect(curl).toContain(target);
    expect(curl).not.toContain("/api/api/");
    const prompt = buildApiKeyAiPrompt("other", {
      baseUrl: "https://api.scripe.example/api",
      whoamiPath: API_KEY_DEFAULT_WHOAMI_PATH,
      openApiSpecPath: "/swagger/v1/swagger.json",
    });
    expect(prompt).toContain(target);
    expect(prompt).toContain("https://api.scripe.example/swagger/v1/swagger.json");
  });

  it("renders endpoints, filters client-side, copies whoami URL, and toggles error reference", async () => {
    render(
      <I18nProvider isolatedPreview initialLanguage="en" locales={[{ en, ar }]}>
        <ApiKeyUnlockedEndpointsPanel
          data={sampleData}
          isLoading={false}
          isUnavailable={false}
          isDenied={false}
          isScopesRestricted={false}
        />
      </I18nProvider>,
    );
    expect(screen.getByText("/api/v1/bookings")).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bookings" } });
    expect(screen.getByText("bookings.read")).toBeVisible();
    expect(screen.queryByText("Verify X-API-Key identity")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: en.apikeys.endpoints.copyWhoami }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        "https://api.scripe.example/api/v1/integrations/connect/whoami",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: en.apikeys.endpoints.errorRef.title }));
    expect(screen.getByText("ApiKey.Unauthorized")).toBeVisible();
    expect(screen.getByText("RateLimit.Exceeded")).toBeVisible();
  });

  it("suppresses endpoints and scopes cleanly when scopes are FLS-restricted (including AR RTL)", () => {
    render(
      <I18nProvider isolatedPreview initialLanguage="ar" locales={[{ en, ar }]}>
        <ApiKeyUnlockedEndpointsPanel
          data={{ ...sampleData, isScopesRestricted: true }}
          isLoading={false}
          isUnavailable={false}
          isDenied={false}
          isScopesRestricted
        />
      </I18nProvider>,
    );
    expect(screen.getByText(ar.apikeys.endpoints.restricted)).toBeVisible();
    expect(screen.queryByText("bookings.read")).toBeNull();
    expect(screen.queryByText("/api/v1/bookings")).toBeNull();
  });
});
