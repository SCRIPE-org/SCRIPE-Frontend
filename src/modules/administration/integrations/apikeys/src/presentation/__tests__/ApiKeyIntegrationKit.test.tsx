import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import {
  API_KEY_ENV_PLACEHOLDER,
  API_KEY_FALLBACK_BASE_URL,
  API_KEY_INTEGRATION_TABS,
  buildApiKeyAiPrompt,
  buildApiKeySnippet,
  resolveSafeApiBaseUrl,
  resolveSafeApiKeyEnvironment,
} from "../components/apiKeyIntegrationPrompts";
import type { ApiKeyEnvironment } from "../../domain/entities/ApiKeyMetadata";
import { ApiKeyQuickStart } from "../components/ApiKeyQuickStart";

const restrictedSet = new Set<string>();
const writeText = vi.fn().mockResolvedValue(undefined);

vi.mock("../viewmodels/useApiKeyRestrictedFields", () => ({
  useIsApiKeyFieldRestricted: () => (field: string) => restrictedSet.has(field),
}));

vi.mock("@core/routing/docs", () => ({
  portalLink: () => new URL("https://docs.example.test/technical/modules/integrations-overview"),
}));

const CANARY_SECRET = "sc_live_CANARY_DO_NOT_LEAK_9f8e7d";

describe("API key OWASP integration kit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    restrictedSet.clear();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
  });

  it("sanitizes base URLs to HTTPS without credentials, query, or hash", () => {
    expect(resolveSafeApiBaseUrl(undefined)).toBe(API_KEY_FALLBACK_BASE_URL);
    expect(resolveSafeApiBaseUrl("http://localhost:5035/api")).toBe(API_KEY_FALLBACK_BASE_URL);
    expect(resolveSafeApiBaseUrl("https://user:pass@api.example.test/api")).toBe(
      API_KEY_FALLBACK_BASE_URL,
    );
    expect(resolveSafeApiBaseUrl("invalid")).toBe(API_KEY_FALLBACK_BASE_URL);
    expect(resolveSafeApiBaseUrl("https://api.example.test/api/?secret=1#hash")).toBe(
      "https://api.example.test/api",
    );
  });

  it("builds hardened zero-secret snippets and English AI prompts across all 6 tabs", () => {
    const ctx = {
      baseUrl: "https://api.example.test/api",
      environment: "Staging" as const,
      scopes: ["reports.read", "bookings.read"],
    };

    for (const tab of API_KEY_INTEGRATION_TABS) {
      const prompt = buildApiKeyAiPrompt(tab, ctx);
      expect(prompt).toContain("NEVER ask me to paste my live API key into chat");
      expect(prompt).toContain("SCRIPE_API_KEY");
      expect(prompt).toContain(API_KEY_ENV_PLACEHOLDER);
      expect(prompt).toContain("X-API-Key");
      expect(prompt).toContain("Staging");
      expect(prompt).toContain("reports.read, bookings.read");
      expect(prompt).not.toContain(CANARY_SECRET);

      if (tab !== "other") {
        const snippet = buildApiKeySnippet(tab, ctx);
        expect(snippet).toContain("SCRIPE_API_KEY");
        expect(snippet).toContain(API_KEY_ENV_PLACEHOLDER);
        expect(snippet).toContain("X-API-Key");
        expect(snippet).toContain("https://api.example.test/api");
        expect(snippet).toContain("Staging");
        expect(snippet).toContain("reports.read, bookings.read");
        expect(snippet).not.toContain(CANARY_SECRET);
      }
    }

    expect(buildApiKeySnippet("python", ctx)).toContain("class _NoRedirect");
    expect(buildApiKeySnippet("python", ctx)).toContain("cleaned.isascii()");
    const curl = buildApiKeySnippet("curl", ctx);
    expect(curl).toContain("#!/usr/bin/env bash");
    expect(curl).toContain("*$'\\r'*|*$'\\n'*");
    expect(curl).not.toContain("--retry-all-errors");
    expect(buildApiKeySnippet("powershell", ctx)).toContain("[uri]::TryCreate(");
    expect(buildApiKeySnippet("powershell", ctx)).toContain(".TotalSeconds -gt 0");
    expect(buildApiKeySnippet("dotnet", ctx)).toContain("delta > TimeSpan.Zero");
    expect(buildApiKeySnippet("go", ctx)).toContain("http.ErrUseLastResponse");
    expect(buildApiKeySnippet("rust", ctx)).toContain("Policy::none()");
    expect(buildApiKeySnippet("java", ctx)).toContain("HttpClient.Redirect.NEVER");
    expect(buildApiKeySnippet("java", ctx)).toContain("[0-9]{1,9}");
    expect(buildApiKeySnippet("php", ctx)).toContain("CURLOPT_FOLLOWLOCATION => false");
    expect(buildApiKeySnippet("php", ctx)).toContain("CURLPROTO_HTTPS");
    expect(buildApiKeySnippet("ruby", ctx)).toContain("OpenSSL::SSL::VERIFY_PEER");
    expect(buildApiKeySnippet("ruby", ctx)).toContain("Net::HTTP.new");
    expect(API_KEY_INTEGRATION_TABS).toHaveLength(11);

    const universal = buildApiKeyAiPrompt("other", ctx);
    for (const marker of [
      "package.json",
      "*.csproj",
      "pyproject.toml",
      "go.mod",
      "composer.json",
      "Gemfile",
      "pom.xml",
    ]) {
      expect(universal).toContain(marker);
    }
  });

  it("omits granted scopes and environment when FLS-restricted or invalid", async () => {
    const ctx = {
      baseUrl: "https://api.example.test/api",
      environment: "Production" as const,
      scopes: ["secret.scope"],
      isScopesRestricted: true,
      isEnvironmentRestricted: true,
    };
    expect(buildApiKeySnippet("node", ctx)).not.toContain("secret.scope");
    expect(buildApiKeySnippet("node", ctx)).not.toContain("Environment:");
    expect(buildApiKeyAiPrompt("other", ctx)).not.toContain("secret.scope");
    expect(buildApiKeyAiPrompt("other", ctx)).not.toContain("Environment:");

    const injected = "Production\nInjected" as ApiKeyEnvironment;
    expect(resolveSafeApiKeyEnvironment(injected, false)).toBeNull();
    expect(buildApiKeySnippet("curl", { environment: injected })).not.toContain("Injected");
    expect(buildApiKeyAiPrompt("other", { environment: injected })).not.toContain("Injected");

    restrictedSet.add("environment");
    render(
      <I18nProvider isolatedPreview initialLanguage="en" locales={[{ en, ar }]}>
        <ApiKeyQuickStart firstUse environment="Staging" scopes={["reports.read"]} />
      </I18nProvider>,
    );
    expect(screen.queryByText(/Environment:/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: en.apikeys.quickstart.copyAiPrompt }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).not.toContain("Staging");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("- Environment:");
  });

  it("renders all 6 tabs with dual Copy snippet and Copy AI prompt controls and honors FLS in UI", async () => {
    restrictedSet.add("scopes");
    render(
      <I18nProvider isolatedPreview initialLanguage="en" locales={[{ en, ar }]}>
        <ApiKeyQuickStart firstUse environment="Production" scopes={["restricted.read"]} />
      </I18nProvider>,
    );

    expect(screen.getByText(en.apikeys.quickstart.contextScopesRedacted)).toBeVisible();
    for (const key of API_KEY_INTEGRATION_TABS) {
      expect(screen.getByRole("tab", { name: en.apikeys.quickstart[key] })).toBeVisible();
    }

    expect(screen.getByRole("button", { name: en.apikeys.quickstart.copySnippet })).toBeVisible();
    expect(screen.getByRole("button", { name: en.apikeys.quickstart.copyAiPrompt })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: en.apikeys.quickstart.copySnippet }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain("curl");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("restricted.read");

    const otherTab = screen.getByRole("tab", { name: en.apikeys.quickstart.other });
    fireEvent.mouseDown(otherTab, { button: 0 });
    fireEvent.click(otherTab);
    expect(screen.queryByRole("button", { name: en.apikeys.quickstart.copySnippet })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: en.apikeys.quickstart.copyAiPrompt }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1]?.[0]).toContain("package.json");
    expect(writeText.mock.calls[1]?.[0]).not.toContain("restricted.read");
  });

  it("keeps code preview LTR and copied AI prompt in English under Arabic RTL", async () => {
    render(
      <I18nProvider isolatedPreview initialLanguage="ar" locales={[{ en, ar }]}>
        <ApiKeyQuickStart firstUse environment="Production" scopes={["reports.read"]} />
      </I18nProvider>,
    );

    expect(screen.getByRole("button", { name: ar.apikeys.quickstart.copySnippet })).toBeVisible();
    expect(screen.getByRole("button", { name: ar.apikeys.quickstart.copyAiPrompt })).toBeVisible();
    expect(screen.getByText(/الإنتاج/)).toBeVisible();
    expect(screen.queryByText(/البيئة: Production/)).toBeNull();
    const pre = document.querySelector("pre");
    expect(pre).toHaveAttribute("dir", "ltr");

    fireEvent.click(screen.getByRole("button", { name: ar.apikeys.quickstart.copyAiPrompt }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toContain(
      "Integrate this server-side repository with the SCRIPE API using an API key.",
    );
  });
});
